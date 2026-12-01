import { useState } from "react";
import StringsCale from "../constants/strings.js";
import {
  ModalOverlayCale,
  ModalCardCale,
  ModalButtonCale,
} from "../styled_components/styled_components.js";

function AcceptRequestModal({ studentId, onClose, onAccepted }) {
  const strings = StringsCale();
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleAccept = async () => {
    setError("");
    setIsSubmitting(true);

    try {
      const response = await fetch(`/api/alumnos/${studentId}/estado`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ estado: "autorizado" }),
      });
      const result = await response.json();

      if (!response.ok || result.ok !== true) {
        throw new Error(
          result.message || result.error || "No se pudo autorizar la solicitud.",
        );
      }

      onAccepted();
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "No se pudo autorizar la solicitud.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ModalOverlayCale onClick={onClose}>
      <ModalCardCale onClick={(e) => e.stopPropagation()}>
        <h2>{strings.acceptRequestTitle}</h2>
        <div className="modal-actions">
          {error && <p role="alert">{error}</p>}
          <ModalButtonCale onClick={onClose} disabled={isSubmitting}>
            {strings.btnCancel}
          </ModalButtonCale>
          <ModalButtonCale
            style={{ background: "var(--color-azulUas)", color: "white" }}
            onClick={handleAccept}
            disabled={isSubmitting}
          >
            {isSubmitting ? "Autorizando..." : strings.btnAccept}
          </ModalButtonCale>
        </div>
      </ModalCardCale>
    </ModalOverlayCale>
  );
}

export default AcceptRequestModal;