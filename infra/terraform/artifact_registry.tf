resource "google_artifact_registry_repository" "images" {
  project       = var.project_id
  location      = var.artifact_region
  repository_id = var.artifact_repo
  format        = "DOCKER"
  description   = "CubePace container images"

  depends_on = [google_project_service.required]
}
