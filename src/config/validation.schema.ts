export function validate(config: Record<string, unknown>) {
  const requiredVariables = [
    'DB_HOST',
    'DB_USERNAME',
    'DB_DATABASE',
    'JWT_SECRET',
  ];

  const missingVariables = requiredVariables.filter((key) => !config[key]);

  if (missingVariables.length > 0) {
    throw new Error(
      `Missing environment variables: ${missingVariables.join(', ')}`,
    );
  }

  const dbPort = Number(config.DB_PORT ?? 3306);
  const appPort = Number(config.PORT ?? 3000);

  if (!Number.isInteger(dbPort) || dbPort <= 0 || dbPort > 65535) {
    throw new Error('DB_PORT must be a valid port number');
  }

  if (!Number.isInteger(appPort) || appPort <= 0 || appPort > 65535) {
    throw new Error('PORT must be a valid port number');
  }

  if (String(config.JWT_SECRET).length < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters long');
  }

  if (config.NODE_ENV === 'production' && !config.DB_SSL_CA_PATH) {
    throw new Error('DB_SSL_CA_PATH is required in production');
  }
  return config;
}
