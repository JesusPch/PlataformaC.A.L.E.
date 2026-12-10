import { useState } from "react";
import StringsCale from "../constants/strings.js";
import {
  ModalOverlayCale,
  ModalCardCale,
  ModalButtonCale,
} from "../styled_components/styled_components.js";

function DeleteStudentModal({ studentId, onClose, onMoved }) {
  const strings = StringsCale();
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleMove = async () => {
    setError("");
    setIsSubmitting(true);

    try {
      const response = await fetch(`/api/alumnos/${studentId}/estado`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ estado: "rezagado" }),
      });
      const result = await response.json();

      if (!response.ok || result.ok !== true) {
        throw new Error(
          result.message || result.error || "No se pudo mover al alumno a rezagados.",
        );
      }

      onMoved();
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "No se pudo mover al alumno a rezagados.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!isSubmitting) {
      onClose();
    }
  };

  return (
    <ModalOverlayCale onClick={handleClose}>
      <ModalCardCale onClick={(e) => e.stopPropagation()}>
        <h2>{strings.deleteStudentTitle}</h2>
        <p>{strings.moveStudentToStrugglingDescription}</p>
        <div className="modal-actions">
          {error && <p role="alert">{error}</p>}
          <ModalButtonCale onClick={handleClose} disabled={isSubmitting}>
            {strings.btnCancel}
          </ModalButtonCale>
          <ModalButtonCale
            className="btn-salir"
            onClick={handleMove}
            disabled={isSubmitting}
          >
            {isSubmitting ? "Moviendo..." : strings.btnDelete}
          </ModalButtonCale>
        </div>
      </ModalCardCale>
    </ModalOverlayCale>
  );
}

export default DeleteStudentModal;