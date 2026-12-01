import { useState } from "react";
import StringsCale from "../constants/strings.js";
import {
  ModalOverlayCale,
  ModalCardCale,
  ModalButtonCale,
  TextAreaCale
} from "../styled_components/styled_components.js";

function RejectRequestModal({ studentId, onClose, onRejected }) {
  const strings = StringsCale();
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleReject = async () => {
    const motivoRechazo = reason.trim();
    if (!motivoRechazo) {
      setError("Escribe el motivo del rechazo.");
      return;
    }

    setError("");
    setIsSubmitting(true);
    try {
      const response = await fetch(`/api/alumnos/${studentId}/estado`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          estado: "rechazado",
          motivo_rechazo: motivoRechazo,
        }),
      });
      const result = await response.json();

      if (!response.ok || result.ok !== true) {
        throw new Error(
          result.message || result.error || "No se pudo rechazar la solicitud.",
        );
      }

      onRejected();
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "No se pudo rechazar la solicitud.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ModalOverlayCale onClick={onClose}>
      <ModalCardCale onClick={(e) => e.stopPropagation()}>
        <h2>{strings.rejectRequestTitle}</h2>
        <div className="modal-actions">
          <TextAreaCale
            className="input-reason"
            placeholder={strings.rejectReasonPlaceholder}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            aria-label="Motivo del rechazo"
            aria-invalid={Boolean(error)}
            disabled={isSubmitting}
          />
          {error && <p role="alert">{error}</p>}
          <ModalButtonCale
            className="btn-cancelar"
            onClick={onClose}
            disabled={isSubmitting}
          >
            {strings.btnCancel}
          </ModalButtonCale>
          <ModalButtonCale
            className="btn-salir"
            onClick={handleReject}
            disabled={isSubmitting}
          >
            {isSubmitting ? "Enviando..." : strings.btnReject}
          </ModalButtonCale>
        </div>
      </ModalCardCale>
    </ModalOverlayCale>
  );
}

export default RejectRequestModal;