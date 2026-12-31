variable "project_id" {
  description = "GCP project ID."
  type        = string
  default     = "cubepace"
}

variable "region" {
  description = "GCP region for Cloud Run services and jobs."
  type        = string
  default     = "asia-southeast1"
}

variable "artifact_region" {
  description = "GCP region for the existing Artifact Registry Docker repository."
  type        = string
  default     = "asia-southeast2"
}

variable "github_repository" {
  description = "GitHub repository allowed to deploy via Workload Identity Federation."
  type        = string
  default     = "yudanis/cubetimer"
}

variable "artifact_repo" {
  description = "Artifact Registry Docker repository ID."
  type        = string
  default     = "cubepace"
}

variable "database_url_secret_id" {
  description = "Existing Secret Manager secret ID containing the external Postgres DATABASE_URL."
  type        = string
  default     = "cubepace-database-url"
}

variable "tf_state_bucket" {
  description = "Existing GCS bucket used for Terraform remote state."
  type        = string
  default     = "cubepace-tfstate"
}

variable "web_image_tag" {
  description = "Image tag for the web Cloud Run service."
  type        = string
  default     = "latest"
}

variable "api_image_tag" {
  description = "Image tag for the API Cloud Run service and migration job."
  type        = string
  default     = "latest"
}

variable "manage_workloads" {
  description = "Create Cloud Run services/jobs. Set false for the first bootstrap apply before images are pushed."
  type        = bool
  default     = true
}

variable "api_public" {
  description = "Allow unauthenticated invocation of the API Cloud Run service."
  type        = bool
  default     = false
}

variable "web_min_instances" {
  description = "Minimum web instances (0 keeps cost at zero when idle)."
  type        = number
  default     = 0
}

variable "web_max_instances" {
  description = "Maximum web instances."
  type        = number
  default     = 2
}

variable "api_min_instances" {
  description = "Minimum API instances (0 keeps cost at zero when idle)."
  type        = number
  default     = 0
}

variable "api_max_instances" {
  description = "Maximum API instances."
  type        = number
  default     = 2
}
