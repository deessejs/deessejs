const unitDatabaseUrl = "postgresql://test:test@127.0.0.1:1/deesse_api_host_unit_test"

process.env.DATABASE_URL = unitDatabaseUrl
process.env.TEST_DATABASE_URL = unitDatabaseUrl
process.env.BETTER_AUTH_SECRET = "unit-test-secret-which-is-long-enough"
