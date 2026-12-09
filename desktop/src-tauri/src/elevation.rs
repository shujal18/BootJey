//! Self-elevation at startup.
//!
//! Writing to a raw disk needs administrator/root rights. On Windows the
//! executable manifest asks Windows for an elevated token (UAC). On macOS and
//! Linux the app launches a second, privileged copy of itself through the
//! operating system's authorization mechanism and then exits.
//!
//! The password is always handled by the OS; this module never reads or stores
//! it. If elevation is declined the app keeps running unprivileged and the UI
//! explains that writes will be denied.

use std::env;

/// Set on the privileged child so it never tries to elevate again.
const ATTEMPTED_ENV: &str = "BOOTJEY_ELEVATION_ATTEMPTED";

#[derive(Debug, PartialEq, Eq)]
pub enum Outcome {
    /// A privileged copy was started; the current process should exit.
    Relaunched,
    /// Elevation was not possible. Keep running unprivileged.
    Unavailable(String),
}

/// True when this process is already the elevated child.
pub fn already_attempted() -> bool {
    env::var_os(ATTEMPTED_ENV).is_some()
}

#[cfg(target_os = "macos")]
pub fn relaunch() -> Outcome {
    macos::relaunch()
}

#[cfg(target_os = "linux")]
pub fn relaunch() -> Outcome {
    linux::relaunch()
}

#[cfg(not(any(target_os = "macos", target_os = "linux")))]
pub fn relaunch() -> Outcome {
    Outcome::Unavailable("self-elevation is not implemented on this platform".into())
}

#[cfg(target_os = "macos")]
mod macos {
    use super::*;
    use std::path::PathBuf;
    use std::process::Command;

    pub fn relaunch() -> Outcome {
        let exe: PathBuf = match env::current_exe() {
            Ok(path) => path,
            Err(error) => return Outcome::Unavailable(format!("cannot locate the app: {error}")),
        };

        // Keep the user's home so preferences and logs stay in the same place.
        // `nohup` keeps the privileged copy alive after the root shell exits.
        let home = env::var("HOME").unwrap_or_else(|_| "/Users".into());
        let command = format!(
            "nohup env {ATTEMPTED_ENV}=1 HOME={} {} >/dev/null 2>&1 &",
            shell_quote(&home),
            shell_quote(&exe.to_string_lossy()),
        );
        let script = format!(
            "do shell script \"{}\" with administrator privileges",
            escape_applescript(&command),
        );

        match Command::new("osascript").arg("-e").arg(script).status() {
            Ok(status) if status.success() => Outcome::Relaunched,
            Ok(status) => Outcome::Unavailable(format!(
                "administrator authorization was not granted ({status})"
            )),
            Err(error) => Outcome::Unavailable(format!(
                "could not open the macOS authorization dialog: {error}"
            )),
        }
    }

    /// Quotes a value for `/bin/sh` (single quotes).
    fn shell_quote(value: &str) -> String {
        format!("'{}'", value.replace('\'', "'\\''"))
    }

    /// Escapes a string for an AppleScript double-quoted literal.
    fn escape_applescript(value: &str) -> String {
        value.replace('\\', "\\\\").replace('"', "\\\"")
    }
}

#[cfg(target_os = "linux")]
mod linux {
    use super::*;
    use std::io::IsTerminal;
    use std::path::{Path, PathBuf};
    use std::process::Command;

    /// Environment the elevated GUI needs; `pkexec` and `sudo` reset it.
    const KEEP_ENV: &[&str] = &[
        "DISPLAY",
        "XAUTHORITY",
        "WAYLAND_DISPLAY",
        "XDG_RUNTIME_DIR",
        "DBUS_SESSION_BUS_ADDRESS",
        "XDG_SESSION_TYPE",
        "LANG",
        "LC_ALL",
    ];

    pub fn relaunch() -> Outcome {
        // An AppImage runs from a temporary FUSE mount. Relaunch the AppImage
        // file itself, not the inner binary, or the mount disappears when this
        // process exits.
        let target = match env::var_os("APPIMAGE")
            .map(PathBuf::from)
            .or_else(|| env::current_exe().ok())
        {
            Some(path) => path,
            None => return Outcome::Unavailable("cannot locate the executable".into()),
        };

        let environment = elevation_environment();

        // Launched from a terminal: replace this process with sudo so the
        // password prompt gets the foreground terminal and no stray parent is
        // left behind.
        if std::io::stdin().is_terminal() {
            let mut command = sudo_command(&target);
            command.env(ATTEMPTED_ENV, "1");
            for entry in &environment {
                if let Some((key, value)) = entry.split_once('=') {
                    command.env(key, value);
                }
            }
            use std::os::unix::process::CommandExt;
            let error = command.exec();
            eprintln!("BootJey: could not run sudo ({error}); trying other methods");
        }

        // Desktop launch: PolicyKit shows a graphical password dialog.
        if let Some(pkexec) = which("pkexec") {
            let mut command = Command::new(pkexec);
            command.arg("env").arg(format!("{ATTEMPTED_ENV}=1"));
            command.args(&environment);
            command.arg(&target);
            if started(command) {
                return Outcome::Relaunched;
            }
        }

        // No usable PolicyKit agent: open a terminal that runs sudo.
        if let Some((emulator, style)) = find_terminal() {
            let mut command = Command::new(emulator);
            command.args(style);
            command.arg("sudo");
            command.arg(format!("--preserve-env={}", KEEP_ENV.join(",")));
            command.arg(format!("--preserve-env={ATTEMPTED_ENV}"));
            command.arg(&target);
            command.env(ATTEMPTED_ENV, "1");
            for entry in &environment {
                if let Some((key, value)) = entry.split_once('=') {
                    command.env(key, value);
                }
            }
            if started(command) {
                return Outcome::Relaunched;
            }
        }

        Outcome::Unavailable(
            "no PolicyKit agent or terminal was found to request administrator rights".into(),
        )
    }

    /// Spawns `command` and confirms it did not fail immediately. PolicyKit and
    /// terminal emulators exit right away when authorization is denied or no
    /// agent is available, so a short check avoids quitting the unprivileged
    /// app with nothing on screen.
    fn started(mut command: Command) -> bool {
        match command.spawn() {
            Ok(mut child) => {
                std::thread::sleep(std::time::Duration::from_millis(2000));
                matches!(child.try_wait(), Ok(None))
            }
            Err(_) => false,
        }
    }

    fn sudo_command(target: &Path) -> Command {
        let mut command = Command::new("sudo");
        command
            .arg(format!("--preserve-env={}", KEEP_ENV.join(",")))
            .arg(format!("--preserve-env={ATTEMPTED_ENV}"))
            .arg(target);
        command
    }

    /// Environment entries passed to the privileged process. Adds the usual
    /// X11 cookie location when the variable is not set, otherwise a root GUI
    /// cannot connect to the user's display.
    fn elevation_environment() -> Vec<String> {
        let mut entries = Vec::new();
        for key in KEEP_ENV {
            if let Ok(value) = env::var(key) {
                entries.push(format!("{key}={value}"));
            }
        }
        if env::var_os("XAUTHORITY").is_none() {
            if let Some(home) = env::var_os("HOME") {
                let cookie = PathBuf::from(home).join(".Xauthority");
                if cookie.exists() {
                    entries.push(format!("XAUTHORITY={}", cookie.display()));
                }
            }
        }
        entries
    }

    fn find_terminal() -> Option<(PathBuf, &'static [&'static str])> {
        const CANDIDATES: &[(&str, &[&str])] = &[
            ("x-terminal-emulator", &["-e"]),
            ("gnome-terminal", &["--"]),
            ("konsole", &["-e"]),
            ("xfce4-terminal", &["-x"]),
            ("xterm", &["-e"]),
        ];
        CANDIDATES
            .iter()
            .find_map(|(name, style)| which(name).map(|path| (path, *style)))
    }

    fn which(program: &str) -> Option<PathBuf> {
        let path = env::var_os("PATH")?;
        env::split_paths(&path)
            .map(|directory| directory.join(program))
            .find(|candidate| is_executable(candidate))
    }

    fn is_executable(path: &Path) -> bool {
        use std::os::unix::fs::PermissionsExt;
        std::fs::metadata(path)
            .map(|metadata| metadata.is_file() && metadata.permissions().mode() & 0o111 != 0)
            .unwrap_or(false)
    }
}
