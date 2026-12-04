use std::fmt;
use std::time::Duration;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum AppEnv {
    Dev,
    Staging,
    Prod,
}

impl AppEnv {
    pub fn parse(value: &str) -> Result<Self, ConfigError> {
        match value.to_ascii_lowercase().as_str() {
            "dev" => Ok(Self::Dev),
            "staging" => Ok(Self::Staging),
            "prod" => Ok(Self::Prod),
            _ => Err(ConfigError::InvalidAppEnv(value.to_string())),
        }
    }
}

#[derive(Debug, Clone)]
#[allow(dead_code)]
pub struct Config {
    pub app_env: AppEnv,
    pub port: u16,
    pub allowed_origins: Vec<String>,
    pub cookie_secure: bool,
    pub database_url: Option<String>,
    pub db_connect_timeout: Duration,
}

#[derive(Debug, PartialEq, Eq)]
pub enum ConfigError {
    InvalidAppEnv(String),
    InvalidPort(String),
    InvalidTimeout(String),
    MissingAllowedOrigins,
}

impl fmt::Display for ConfigError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::InvalidAppEnv(v) => {
                write!(f, "invalid APP_ENV: {v} (expected dev, staging, or prod)")
            }
            Self::InvalidPort(v) => write!(f, "invalid PORT: {v}"),
            Self::InvalidTimeout(v) => write!(f, "invalid DB_CONNECT_TIMEOUT_SECONDS: {v}"),
            Self::MissingAllowedOrigins => {
                write!(f, "ALLOWED_ORIGINS is required when APP_ENV is not dev")
            }
        }
    }
}

impl std::error::Error for ConfigError {}

impl Config {
    pub fn from_env() -> Result<Self, ConfigError> {
        Self::from_map(std::env::vars())
    }

    pub fn from_map<I, K, V>(vars: I) -> Result<Self, ConfigError>
    where
        I: IntoIterator<Item = (K, V)>,
        K: AsRef<str>,
        V: AsRef<str>,
    {
        let mut map = std::collections::HashMap::new();
        for (k, v) in vars {
            map.insert(k.as_ref().to_string(), v.as_ref().to_string());
        }

        let app_env = map
            .get("APP_ENV")
            .map(|v| AppEnv::parse(v))
            .transpose()?
            .unwrap_or(AppEnv::Dev);

        let port = map
            .get("PORT")
            .map(|v| {
                v.parse::<u16>()
                    .map_err(|_| ConfigError::InvalidPort(v.clone()))
            })
            .transpose()?
            .unwrap_or(8080);

        let timeout = map
            .get("DB_CONNECT_TIMEOUT_SECONDS")
            .map(|v| {
                let seconds: u64 = v
                    .parse()
                    .map_err(|_| ConfigError::InvalidTimeout(v.clone()))?;
                if seconds == 0 || seconds > 30 {
                    return Err(ConfigError::InvalidTimeout(v.clone()));
                }
                Ok(Duration::from_secs(seconds))
            })
            .transpose()?
            .unwrap_or(Duration::from_secs(2));

        let allowed_origins: Vec<String> = map
            .get("ALLOWED_ORIGINS")
            .map(|v| {
                v.split(',')
                    .map(str::trim)
                    .filter(|s| !s.is_empty())
                    .map(String::from)
                    .collect()
            })
            .unwrap_or_default();

        let cookie_secure = map
            .get("COOKIE_SECURE")
            .map(|v| v.eq_ignore_ascii_case("true"))
            .unwrap_or(app_env != AppEnv::Dev);

        if app_env != AppEnv::Dev && allowed_origins.is_empty() {
            return Err(ConfigError::MissingAllowedOrigins);
        }

        let database_url = map
            .get("DATABASE_URL")
            .filter(|v| !v.trim().is_empty())
            .cloned();

        Ok(Self {
            app_env,
            port,
            allowed_origins,
            cookie_secure,
            database_url,
            db_connect_timeout: timeout,
        })
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn valid_dev_config_with_defaults() {
        let cfg = Config::from_map(std::iter::empty::<(&str, &str)>()).unwrap();
        assert_eq!(cfg.app_env, AppEnv::Dev);
        assert_eq!(cfg.port, 8080);
        assert!(cfg.allowed_origins.is_empty());
        assert!(cfg.database_url.is_none());
        assert_eq!(cfg.db_connect_timeout, Duration::from_secs(2));
    }

    #[test]
    fn invalid_app_env_is_rejected() {
        let err = Config::from_map(vec![("APP_ENV", "production-ish")]).unwrap_err();
        assert_eq!(err, ConfigError::InvalidAppEnv("production-ish".into()));
    }

    #[test]
    fn invalid_port_is_rejected() {
        let err = Config::from_map(vec![("PORT", "not-a-port")]).unwrap_err();
        assert_eq!(err, ConfigError::InvalidPort("not-a-port".into()));
    }

    #[test]
    fn invalid_timeout_is_rejected() {
        let err = Config::from_map(vec![("DB_CONNECT_TIMEOUT_SECONDS", "0")]).unwrap_err();
        assert_eq!(err, ConfigError::InvalidTimeout("0".into()));
    }

    #[test]
    fn prod_requires_allowed_origins() {
        let err = Config::from_map(vec![("APP_ENV", "prod")]).unwrap_err();
        assert_eq!(err, ConfigError::MissingAllowedOrigins);
    }
}
