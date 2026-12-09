import { useState } from "react";

import StringsCale from "../constants/strings";
import {
  ModalOverlayCale,
  ModalCardCale,
  ButtonCale,
  InputFormCale,
  InputSelectHours,
  CardView,
} from "../styled_components/styled_components";
import { useSetHoursRequired } from "../hooks/useSetHoursRequired";
import "../styles/create-activity-screen.css";

function CreateActivitiesModal({ onClose, onCreate }) {
  const { hourOptions } = useSetHoursRequired();
  const strings = StringsCale();
  const [name, setName] = useState("");
  const [hours, setHours] = useState("0");
  const [file, setFile] = useState(null);
  const [link, setLink] = useState("");
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const selectFile = (selectedFile) => {
    if (!selectedFile) {
      return;
    }

    if (
      selectedFile.type !== "application/pdf" ||
      selectedFile.size > 5 * 1024 * 1024
    ) {
      setError("Selecciona un PDF válido de hasta 5 MB.");
      return;
    }

    setError("");
    setFile(selectedFile);
  };

  const handleFileChange = (event) => {
    selectFile(event.target.files?.[0]);
    event.target.value = "";
  };

  const handleFileDrop = (event) => {
    event.preventDefault();
    selectFile(event.dataTransfer.files?.[0]);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const trimmedLink = link.trim();

    if (!name.trim()) {
      setError("Escribe el nombre de la actividad.");
      return;
    }

    if (!file && !trimmedLink) {
      setError("Adjunta un PDF o ingresa un enlace.");
      return;
    }

    setError("");
    setIsSaving(true);
    try {
      await onCreate({
        name,
        hours: Number(hours),
        file,
        link: trimmedLink,
      });
      onClose();
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "No se pudo crear la actividad.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <ModalOverlayCale className="modal-container">
      <ModalCardCale className="modal-activity">
        <div className="modal-header-top">
          <span
            className="material-symbols-outlined black-icon"
            onClick={onClose}
          >
            arrow_back
          </span>
          <h3>{strings.makeActivity}</h3>
        </div>

        <form className="form-container-modal" onSubmit={handleSubmit}>
          <InputFormCale
            type="text"
            placeholder={strings.nameActivity}
            className="inputs-create"
            maxLength={150}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />

          <div className="hours-required-styles">
            <InputSelectHours
              value={hours}
              onChange={(event) => setHours(event.target.value)}
            >
              {hourOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </InputSelectHours>

            <p className="hours-label-text">{strings.hoursRequired}</p>
          </div>

          <h4 className="upload-subtitle">Adjunte el archivo o enlace de la actividad</h4>

          <CardView
            className="upload-pdf-container-styles"
            onDragOver={(event) => event.preventDefault()}
            onDrop={handleFileDrop}
          >
            <h3>{file ? file.name : strings.dragPDF}</h3>
            <ButtonCale as="label" type="button" className="btn-upload-activity">
              {strings.uploadImageButton}
              <span className="material-symbols-outlined">upload</span>
              <input
                type="file"
                accept="application/pdf"
                hidden
                onChange={handleFileChange}
              />
            </ButtonCale>
          </CardView>

          <InputFormCale
            type="url"
            placeholder={strings.placeHolderLink}
            className="inputs-create"
            value={link}
            onChange={(event) => setLink(event.target.value)}
          />

          {error && <p role="alert">{error}</p>}

          <ButtonCale
            type="submit"
            className="btn-create-submit"
            disabled={isSaving}
          >
            {isSaving ? "Guardando..." : strings.createActivity}
          </ButtonCale>
        </form>
      </ModalCardCale>
    </ModalOverlayCale>
  );
}

export default CreateActivitiesModal;
