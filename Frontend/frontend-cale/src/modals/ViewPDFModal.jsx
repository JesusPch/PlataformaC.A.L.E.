import { useEffect, useState } from "react";
import {
  ModalOverlayCale,
  ModalPDFCardCale,
} from "../styled_components/styled_components";

function ViewPDF({
  studentId,
  source,
  title = "Comprobante de inscripción",
  onClose,
}) {
  const [pdfUrl, setPdfUrl] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    let objectUrl;

    async function loadReceipt() {
      setIsLoading(true);
      setError("");
      setPdfUrl("");

      if (source && !source.startsWith("/api/")) {
        setPdfUrl(source);
        setIsLoading(false);
        return;
      }

      if (!source && (studentId === null || studentId === undefined)) {
        setError("No se seleccionó un alumno.");
        setIsLoading(false);
        return;
      }

      try {
        const response = await fetch(
          source || `/api/alumnos/${encodeURIComponent(studentId)}/recibo`,
          { signal: controller.signal },
        );

        if (!response.ok) {
          if (response.status === 403) {
            throw new Error(
              source
                ? "No tienes permiso para consultar este PDF."
                : "El backend no permite consultar este comprobante. Revisa la configuración local o los permisos.",
            );
          }
          if (response.status === 404) {
            throw new Error(
              source
                ? "No se encontró el PDF de esta actividad."
                : "No se encontró el comprobante de este alumno.",
            );
          }
          throw new Error(
            `No se pudo cargar ${source ? "el PDF" : "el comprobante"} (HTTP ${response.status}).`,
          );
        }

        const contentType = response.headers.get("content-type") || "";
        if (!contentType.toLowerCase().includes("application/pdf")) {
          throw new Error("El servidor no devolvió un archivo PDF válido.");
        }

        const pdfBlob = await response.blob();
        if (pdfBlob.size === 0) {
          throw new Error("El archivo PDF recibido está vacío.");
        }

        objectUrl = URL.createObjectURL(pdfBlob);
        setPdfUrl(objectUrl);
      } catch (requestError) {
        if (requestError.name !== "AbortError") {
          setError(
            requestError instanceof Error
              ? requestError.message
              : "No se pudo cargar el PDF.",
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    loadReceipt();

    return () => {
      controller.abort();
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [studentId, source]);

  return (
    <ModalOverlayCale onClick={onClose}>
      <ModalPDFCardCale
        className="pdf-modal"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="pdf-modal-container">
          <div className="pdf-modal-header">
            <div>
              <span className="material-symbols-outlined docs-icon">docs</span>
              <span className="modal-title">{title}</span>
            </div>
            <span
              onClick={onClose}
              className="material-symbols-outlined close-icon"
              role="button"
              tabIndex={0}
              aria-label={`Cerrar ${title.toLocaleLowerCase()}`}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  onClose();
                }
              }}
            >
              close
            </span>
          </div>
          <div className="pdf-container">
            {isLoading && (
              <p role="status">
                {source ? "Cargando archivo..." : "Cargando comprobante..."}
              </p>
            )}
            {!isLoading && error && <p role="alert">{error}</p>}
            {!isLoading && !error && pdfUrl && (
              <iframe
                className="pdf-viewer"
                src={pdfUrl}
                title={title}
              />
            )}
          </div>
        </div>
      </ModalPDFCardCale>
    </ModalOverlayCale>
  );
}

export default ViewPDF;
