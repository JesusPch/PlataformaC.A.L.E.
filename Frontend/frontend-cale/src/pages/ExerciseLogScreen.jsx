import { useState } from "react";
import "../styles/exercise-log-screen.css";
import {
  CardView,
  ActivityCircle,
  ButtonCale,
  StatusCircleCale,
  ListHeaderCale,
  IconButtonCale
} from "../styled_components/styled_components.js";
import StringsCale from "../constants/strings.js";
import pdfPrueba from "../assets/instrucciones-prueba.pdf";
import logoIlovepdf from "../assets/ilovepdf-logo.png";
import navegadores from "../assets/navegadores.png";
import googleBusqueda from "../assets/google-busqueda.png";
import wordAPdf from "../assets/word-a-pdf.png";
import wordAPdf2 from "../assets/word-a-pdf2.png";
import ViewGif from "../modals/ViewGifModal.jsx";
import { useAdminActivitiesList } from "../hooks/useAdminActivitiesList";
import ShowRejectionMessage from "../modals/ShowRejectionMessage.jsx";

function getReviewStatus(status) {
  switch (status?.trim().toLocaleLowerCase()) {
    case "pendiente":
      return "pending";
    case "autorizado":
      return "approved";
    case "rechazado":
      return "rejected";
    default:
      return "unsubmitted";
  }
}

function StudentExerciseLogScreen() {

  const strings = StringsCale();
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [activeModal, setActiveModal] = useState(null);
  const [selectedRejectionMessage, setSelectedRejectionMessage] = useState("");

  const toggleModel = () => {
    setIsModalOpen(!isModalOpen);
  };

  const {
    activities,
    isLoading: isLoadingActivities,
    error: activitiesError,
  } = useAdminActivitiesList();

  return (
    <section className="exercise-log">
      <article className="exercise-list">
        <p className="exercise-instruction">
          {strings.exerciseCardInstruction}
        </p>
        <div className="exercise-box">
          <ListHeaderCale className="exercise-header">
            <span>N°</span>
            <span>Nombre de actividad</span>
            <span>Recursos de actividad</span>
            <span>Entrega</span>
            <span>Retroalimentación</span>
          </ListHeaderCale>
          {
            activities.map((activity, index) => {
              const status = getReviewStatus(activity.estado_revision);
              const rejectionMessage = activity.mensaje_rechazo?.trim() || "";

              return (
                <div key={activity.id} className="exercise-row">
                  <ActivityCircle className="exercise-number">{index + 1}.</ActivityCircle>
                  <span>{activity.name}</span>
                  <div className="exercise-info">
                    <div className="exercise-download">
                      {activity.resource && (
                        <a
                          href={activity.resource}
                          target="_blank"
                          rel="noreferrer"
                          aria-label="Ver PDF"
                        >
                          {strings.pdfInstructions}
                          <span className="material-symbols-outlined icono-pdf">
                            picture_as_pdf
                          </span>
                        </a>
                      )}
                      {activity.link && (
                        <a
                          href={activity.link}
                          target="_blank"
                          rel="noreferrer"
                          aria-label="Ir a enlace"
                        >
                          {strings.linkActivity}
                          <span className="material-symbols-outlined icono-link">
                            link
                          </span>
                        </a>
                      )}
                    </div>
                  </div>
                  <div className="upload-container">
                    {status === "unsubmitted" ? (
                      <>
                        <div className="upload-row">
                          <ButtonCale as="label" className="btn-upload">
                            {strings.btnSendFile}
                            <span className="material-symbols-outlined">upload</span>
                            <input type="file" accept="application/pdf" hidden />
                          </ButtonCale>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="upload-row">
                          <span>Nombre archivo</span>
                          <a
                            href={activity.resource}
                            target="_blank"
                            rel="noreferrer"
                            aria-label="Ver PDF de evidencia"
                          >
                            <span className="material-symbols-outlined icono-pdf">
                              picture_as_pdf
                            </span>
                          </a>
                          <span className="material-symbols-outlined btn-disable">
                            close
                          </span>
                        </div>
                        <div className="upload-row">
                          <ButtonCale as="label" className="btn-upload">
                            {strings.btnChangeFile}
                            <span className="material-symbols-outlined">upload</span>
                            <input type="file" accept="application/pdf" hidden />
                          </ButtonCale>
                        </div>
                      </>
                    )}
                  </div>
                  <div className="status-container">
                    {status === "approved" && (
                      <div className="status-approved" aria-label="Estado: Autorizado">
                        <span className="material-symbols-outlined approved" aria-hidden="true">
                          check
                        </span>
                        <span className="status-label">Autorizado</span>
                      </div>
                    )}
                    {status === "rejected" && (
                      <div className="status-rejection-container">
                        <span className="material-symbols-outlined rejected" aria-hidden="true">
                          close
                        </span>
                        <span className="status-label">Rechazado</span>
                        <button
                          type="button"
                          className="material-symbols-outlined rejection-message"
                          aria-label="Ver motivo del rechazo"
                          onClick={() => {
                            setSelectedRejectionMessage(rejectionMessage);
                            setActiveModal("showRejectionMessage");
                          }}
                        >
                          live_help
                        </button>
                      </div>
                    )}
                    {status === "pending" && (
                      <span className="pending">En revisión</span>
                    )}
                    {status === "unsubmitted" && (
                      <span className="status-label">Sin entregar</span>
                    )}
                  </div>
                </div>
              )
            })
          }
        </div>

      </article>

      <article className="pdf-convert-guide">
        <CardView className="pdf-guide">
          <h3>{strings.pdfGuideTitle}</h3>
          <h3>{strings.pdfGuideSubtitle}</h3>
          <div>
            <img
              src={logoIlovepdf}
              alt={strings.altIlovepdfLogo}
              className="guide-logo"
            />
            <ButtonCale className="btn-gif" onClick={toggleModel}>
              {strings.btnSeeGif}
              <span className="material-symbols-outlined">gif_box</span>
            </ButtonCale>
          </div>
          <ol>
            <li>
              {strings.pdfGuideStep1}
              <img
                src={navegadores}
                alt={strings.altBrowsers}
                className="guide-image"
              />
            </li>
            <li>
              {strings.pdfGuideStep2}{" "}
              <a
                href="https://www.ilovepdf.com/es"
                target="_blank"
                rel="noreferrer"
              >
                https://www.ilovepdf.com/es
              </a>
              <img
                src={googleBusqueda}
                alt={strings.altGoogleSearch}
                className="guide-image"
              />
            </li>
            <li>
              {strings.pdfGuideStep3}
              <div className="guide-images">
                <img src={wordAPdf} alt={strings.altWordToPdf} />
                <img src={wordAPdf2} alt={strings.altWordToPdfButton} />
              </div>
            </li>
            <li>
              {strings.pdfGuideStep4Start}{" "}
              <strong>{strings.pdfGuideStep4Bold}</strong> {strings.pdfGuideStep4}
            </li>
            <li>{strings.pdfGuideStep5}</li>
            <li>{strings.pdfGuideStep6}</li>
          </ol>
        </CardView>
      </article>

      {isModalOpen && <ViewGif onClose={() => setIsModalOpen(false)} />}
      {activeModal === "showRejectionMessage" && (
        <ShowRejectionMessage
          rejectionMessage={
            selectedRejectionMessage || "No se proporcionó un motivo de rechazo."
          }
          onClose={() => setActiveModal(null)}
        />
      )}
    </section>
  );
}

export default StudentExerciseLogScreen;
