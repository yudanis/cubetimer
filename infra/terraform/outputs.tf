output "web_url" {
  description = "Public URL of the CubePace web service."
  value       = var.manage_workloads ? google_cloud_run_v2_service.web[0].uri : null
}

output "api_url" {
  description = "URL of the CubePace API service."
  value       = var.manage_workloads ? google_cloud_run_v2_service.api[0].uri : null
}

output "migration_job_name" {
  description = "Cloud Run job that applies Prisma migrations."
  value       = var.manage_workloads ? google_cloud_run_v2_job.migrate[0].name : null
}

output "artifact_repository" {
  description = "Artifact Registry Docker repository path."
  value       = "${var.artifact_region}-docker.pkg.dev/${var.project_id}/${google_artifact_registry_repository.images.repository_id}"
}

output "github_deployer_service_account" {
  description = "Set this as the GitHub variable GCP_DEPLOYER_SERVICE_ACCOUNT."
  value       = google_service_account.deployer.email
}

output "github_workload_identity_provider" {
  description = "Set this as the GitHub variable GCP_WORKLOAD_IDENTITY_PROVIDER."
  value       = google_iam_workload_identity_pool_provider.github.name
}

output "database_secret_id" {
  description = "Secret Manager secret holding DATABASE_URL."
  value       = data.google_secret_manager_secret.database_url.secret_id
}
