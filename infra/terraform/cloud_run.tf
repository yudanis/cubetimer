locals {
  image_base = "${var.artifact_region}-docker.pkg.dev/${var.project_id}/${google_artifact_registry_repository.images.repository_id}"
  web_image  = "${local.image_base}/web:${var.web_image_tag}"
  api_image  = "${local.image_base}/api:${var.api_image_tag}"
}

resource "google_cloud_run_v2_service" "web" {
  count = var.manage_workloads ? 1 : 0

  project             = var.project_id
  name                = "cubepace-web"
  deletion_protection = false
  location            = var.region
  ingress             = "INGRESS_TRAFFIC_ALL"

  template {
    service_account = google_service_account.web.email

    scaling {
      min_instance_count = var.web_min_instances
      max_instance_count = var.web_max_instances
    }

    containers {
      image = local.web_image

      ports {
        container_port = 8080
      }

      resources {
        limits = {
          cpu    = "1"
          memory = "512Mi"
        }
      }

      env {
        name  = "NODE_ENV"
        value = "production"
      }

      startup_probe {
        http_get {
          path = "/"
        }
        initial_delay_seconds = 5
        timeout_seconds       = 3
        period_seconds        = 5
        failure_threshold     = 10
      }

      liveness_probe {
        http_get {
          path = "/"
        }
        timeout_seconds   = 3
        period_seconds    = 15
        failure_threshold = 3
      }
    }
  }

  depends_on = [
    google_project_service.required,
    google_artifact_registry_repository_iam_member.cloud_run_agent_reader,
    google_artifact_registry_repository_iam_member.runtime_reader,
  ]
}

resource "google_cloud_run_v2_service_iam_member" "web_public" {
  count = var.manage_workloads ? 1 : 0

  project  = var.project_id
  location = var.region
  name     = google_cloud_run_v2_service.web[0].name
  role     = "roles/run.invoker"
  member   = "allUsers"
}

resource "google_cloud_run_v2_service" "api" {
  count = var.manage_workloads ? 1 : 0

  project             = var.project_id
  name                = "cubepace-api"
  deletion_protection = false
  location            = var.region
  ingress             = "INGRESS_TRAFFIC_ALL"

  template {
    service_account = google_service_account.api.email

    scaling {
      min_instance_count = var.api_min_instances
      max_instance_count = var.api_max_instances
    }

    containers {
      image = local.api_image

      ports {
        container_port = 8080
      }

      resources {
        limits = {
          cpu    = "1"
          memory = "512Mi"
        }
      }

      env {
        name  = "NODE_ENV"
        value = "production"
      }

      env {
        name  = "ENABLE_TEST_ERRORS"
        value = "false"
      }

      env {
        name = "DATABASE_URL"
        value_source {
          secret_key_ref {
            secret  = data.google_secret_manager_secret.database_url.secret_id
            version = "latest"
          }
        }
      }

      startup_probe {
        http_get {
          path = "/health"
        }
        initial_delay_seconds = 5
        timeout_seconds       = 3
        period_seconds        = 5
        failure_threshold     = 10
      }

      liveness_probe {
        http_get {
          path = "/health"
        }
        timeout_seconds   = 3
        period_seconds    = 15
        failure_threshold = 3
      }
    }
  }

  depends_on = [
    google_project_service.required,
    google_artifact_registry_repository_iam_member.cloud_run_agent_reader,
    google_artifact_registry_repository_iam_member.runtime_reader,
    google_secret_manager_secret_iam_member.api_database_url,
  ]
}

resource "google_cloud_run_v2_service_iam_member" "api_public" {
  count = (var.manage_workloads && var.api_public) ? 1 : 0

  project  = var.project_id
  location = var.region
  name     = google_cloud_run_v2_service.api[0].name
  role     = "roles/run.invoker"
  member   = "allUsers"
}

resource "google_cloud_run_v2_job" "migrate" {
  count = var.manage_workloads ? 1 : 0

  project             = var.project_id
  name                = "cubepace-migrate"
  deletion_protection = false
  location            = var.region

  template {
    template {
      service_account = google_service_account.api.email
      max_retries     = 1
      timeout         = "600s"

      containers {
        image = local.api_image

        command = [
          "node",
          "node_modules/prisma/build/index.js",
          "migrate",
          "deploy",
          "--schema",
          "prisma/schema.prisma",
        ]

        resources {
          limits = {
            cpu    = "1"
            memory = "512Mi"
          }
        }

        env {
          name  = "NODE_ENV"
          value = "production"
        }

        env {
          name = "DATABASE_URL"
          value_source {
            secret_key_ref {
              secret  = data.google_secret_manager_secret.database_url.secret_id
              version = "latest"
            }
          }
        }
      }
    }
  }

  depends_on = [
    google_project_service.required,
    google_secret_manager_secret_iam_member.api_database_url,
  ]
}
