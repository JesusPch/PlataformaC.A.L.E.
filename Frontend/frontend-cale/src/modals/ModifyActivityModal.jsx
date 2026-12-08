import { useState } from "react";

import StringsCale from "../constants/strings";
import {
  ModalOverlayCale,
  ModalCardCale,
  ButtonCale,
  InputFormCale,
  InputSelectHours,
  CardView,
  ModifyActivity,
} from "../styled_components/styled_components";
import "../styles/create-activity-screen.css";

function ModifyActivityModal({onClose}) {
  const [isOpen, setIsOpen] = useState(true);
  if (!isOpen) return null;

  const strings = StringsCale();

  return (
    <ModalOverlayCale>
      <ModalCardCale className="modal-activity">
        <div className="modal-header-top">
          <span
            className="material-symbols-outlined black-icon"
            onClick={onClose}
            
          >
            arrow_back
          </span>
          <h3>{strings.modifyActivity}</h3>
        </div>

        <div className="form-container-modal">
          <InputFormCale
            type="text"
            placeholder={strings.nameActivity}
            className="inputs-create"
          />
          
          <h4 className="upload-subtitle">Adjunte el archivo o enlace de la actividad</h4>


          <input className="hide-input" type="file" />
          <CardView className="upload-pdf-container-styles">
            <h3>{strings.dragPDF}</h3>
            <ButtonCale as="label" type="button" className="btn-upload-activity">
              {strings.uploadImageButton}
              <span className="material-symbols-outlined">upload</span>
              <input type="file" accept="application/pdf" hidden />
            </ButtonCale>
          </CardView>

          <InputFormCale
            type="text"
            placeholder={strings.placeHolderLink}
            className="inputs-create"
          />

          <ButtonCale className="btn-create-submit">
            {strings.btnmodifyActivity}
          </ButtonCale>
        </div>
      </ModalCardCale>
    </ModalOverlayCale>
  );
}

export default ModifyActivityModal;
