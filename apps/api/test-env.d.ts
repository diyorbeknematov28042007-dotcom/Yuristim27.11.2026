declare namespace Cloudflare {
  interface Env {
    TEST_MIGRATIONS: D1Migration[];
    PRIVATE_FILES: R2Bucket;
    BACKUPS: R2Bucket;
  }
}
