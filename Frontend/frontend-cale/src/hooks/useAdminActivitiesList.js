import { useEffect, useState } from "react";

const API_URL = "/api/actividades-admin";

function mapActivity(activity) {
  if (
    !activity ||
    activity.id_actividad === undefined ||
    typeof activity.titulo_actividad !== "string"
  ) {
    throw new Error("La API devolvió una actividad con datos inválidos.");
  }

  return {
    id: activity.id_actividad,
    name: activity.titulo_actividad,
    resource: activity.pdf_actividad_key || "",
    link: activity.enlace || "",
    requiredHours: Number(activity.horas_requeridas) || 0,
    estado_revision: activity.estado_revision,
    mensaje_rechazo: activity.mensaje_rechazo,
  };
}

async function readApiResponse(response, fallbackMessage) {
  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error(
      `${fallbackMessage} (HTTP ${response.status}; respuesta no válida).`,
    );
  }

  if (!result || typeof result !== "object") {
    throw new Error(
      `${fallbackMessage} (HTTP ${response.status}; respuesta no válida).`,
    );
  }

  if (!response.ok || result.ok !== true) {
    throw new Error(result.error || result.message || fallbackMessage);
  }

  return result;
}

function createFormData(
  { name, file, link, hours },
  includeAdminId = false,
) {
  const formData = new FormData();
  formData.append("titulo_actividad", name.trim());
  formData.append("horas_requeridas", String(hours ?? 0));
  formData.append("enlace", link || "");

  if (includeAdminId) {
    const adminId = sessionStorage.getItem("adminId");
    if (!adminId) {
      throw new Error("Inicia sesión como administrador para guardar actividades.");
    }
    formData.append("id_usuario", adminId);
  }

  if (file) {
    formData.append("file", file);
  }

  return formData;
}

export function useAdminActivitiesList() {
  const [activities, setActivities] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshVersion, setRefreshVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function fetchActivities() {
      setIsLoading(true);
      setError("");

      try {
        const response = await fetch(API_URL, { signal: controller.signal });
        const result = await readApiResponse(
          response,
          "No se pudo cargar la lista de actividades.",
        );

        if (!Array.isArray(result.data)) {
          throw new Error("La respuesta de actividades no tiene un formato válido.");
        }

        setActivities(result.data.map(mapActivity));
      } catch (requestError) {
        if (requestError.name !== "AbortError") {
          setError(
            requestError instanceof Error
              ? requestError.message
              : "No se pudo cargar la lista de actividades.",
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    fetchActivities();
    return () => controller.abort();
  }, [refreshVersion]);

  async function createActivity(activityInput) {
    const response = await fetch(API_URL, {
      method: "POST",
      body: createFormData(activityInput, true),
    });
    const result = await readApiResponse(
      response,
      "No se pudo crear la actividad.",
    );
    const activity = mapActivity(result.data);
    setError("");
    setActivities((currentActivities) => [...currentActivities, activity]);
    setRefreshVersion((version) => version + 1);
  }

  async function updateActivity(id, activityInput) {
    const response = await fetch(`${API_URL}/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: createFormData(activityInput),
    });
    const result = await readApiResponse(
      response,
      "No se pudo modificar la actividad.",
    );
    const activity = mapActivity(result.data);
    setError("");
    setActivities((currentActivities) =>
      currentActivities.map((current) =>
        current.id === activity.id ? activity : current,
      ),
    );
    setRefreshVersion((version) => version + 1);
  }

  async function deleteActivity(id) {
    const response = await fetch(`${API_URL}/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    await readApiResponse(response, "No se pudo eliminar la actividad.");
    setError("");
    setActivities((currentActivities) =>
      currentActivities.filter((activity) => activity.id !== id),
    );
    setRefreshVersion((version) => version + 1);
  }

  return {
    activities,
    isLoading,
    error,
    createActivity,
    updateActivity,
    deleteActivity,
  };
}
