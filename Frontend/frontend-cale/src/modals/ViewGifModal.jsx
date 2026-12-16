
import { useEffect, useState } from "react";
import {
  ModalOverlayCale,
  ModalGifCardCale,
} from "../styled_components/styled_components";
import StringsCale from "../constants/strings";
import iLovepdfGif from "../assets/ilovepdf_tutorial.gif";

function ViewGif({ onClose }) {
  const strings = StringsCale();
  const [gifUrl, setGifUrl] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  useEffect(() => {
    const controller = new AbortController();
    let objectUrl = "";

    async function loadGifFromFrameZero() {
      setIsLoading(true);
      setGifUrl("");

      try {
        const response = await fetch(iLovepdfGif, {
          signal: controller.signal,
        });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        const gifBlob = await response.blob();
        if (controller.signal.aborted) {
          return;
        }

        // A fresh blob URL forces the browser image decoder to start the GIF from frame 0.
        objectUrl = URL.createObjectURL(gifBlob);
        setGifUrl(objectUrl);
      } catch (error) {
        if (error.name !== "AbortError") {
          setGifUrl(`${iLovepdfGif}?t=${Date.now()}`);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    loadGifFromFrameZero();

    return () => {
      controller.abort();
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, []);

  return (
    <ModalOverlayCale onClick={onClose}>
      <ModalGifCardCale
        role="dialog"
        aria-modal="true"
        aria-labelledby="gif-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="gif-modal-header">
          <div className="gif-modal-title-group">
            <span
              className="material-symbols-outlined gif-modal-icon"
              aria-hidden="true"
            >
              school
            </span>
            <div className="gif-modal-headings">
              <span className="gif-modal-eyebrow">
                C.A.L.E. · Material de apoyo
              </span>
              <h2 id="gif-modal-title" className="gif-modal-title">
                Guía visual: Conversión de Word a PDF
              </h2>
            </div>
          </div>

          <button
            type="button"
            className="gif-modal-close"
            onClick={onClose}
            aria-label="Cerrar guía visual"
            title="Cerrar"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="18"
              height="18"
              fill="currentColor"
              className="bi bi-x-lg"
              viewBox="0 0 16 16"
              aria-hidden="true"
            >
              <path d="M2.146 2.854a.5.5 0 1 1 .708-.708L8 7.293l5.146-5.147a.5.5 0 0 1 .708.708L8.707 8l5.147 5.146a.5.5 0 0 1-.708.708L8 8.707l-5.146 5.147a.5.5 0 0 1-.708-.708L7.293 8z" />
            </svg>
          </button>
        </header>

        <div className="gif-modal-body">
          <div className="gif-frame">
            {isLoading && (
              <p className="gif-loading" role="status">
                Cargando guía visual...
              </p>
            )}
            {!isLoading && gifUrl && (
              <img
                src={gifUrl}
                alt={strings.altImgGifCale}
                className="gif-styles"
              />
            )}
          </div>
        </div>

        <footer className="gif-modal-footer">
          <p className="gif-modal-caption">
            Verifica que tu archivo PDF sea legible antes de subir tu evidencia a
            la bitácora.
          </p>
        </footer>
      </ModalGifCardCale>
    </ModalOverlayCale>
  );
}

export default ViewGif;
