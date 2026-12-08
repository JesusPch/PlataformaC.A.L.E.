import { useState } from "react";
import "../styles/exercise-log-screen.css";
import {
  CardView,
  ActivityCircle,
  ButtonCale,
  StatusCircleCale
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


function StudentExerciseLogScreen() {

  const strings = StringsCale();
  const [isModalOpen, setIsModalOpen] = useState(false);

  const toggleModel = () => {
    setIsModalOpen(!isModalOpen);
  };

  const {
    activities,
    isLoading: isLoadingActivities,
    error: activitiesError,
  } = useAdminActivitiesList();

  var n = 0;

  return (
    <section className="exercise-log">
      <article className="exercise-list">
        <p className="exercise-instruction">
          {strings.exerciseCardInstruction}
        </p>
        <div className="exercise-box">
          {
            activities.map((activity) => {
              n += 1;
              return (
              <div key={activity.id} className="exercise-row">
                <ActivityCircle className="exercise-number">{n + "."}</ActivityCircle>
                <div className="exercise-info">
                  <span>{activity.name}</span>
                  <div className="exercise-download">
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
                  </div>
                </div>
                <ButtonCale as="label" className="btn-upload">
                  {strings.btnSendFile}
                  <span className="material-symbols-outlined">upload</span>
                  <input type="file" accept="application/pdf" hidden />
                </ButtonCale>
                <StatusCircleCale className="sin-entregar" />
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
    </section>
  );
}

export default StudentExerciseLogScreen;
