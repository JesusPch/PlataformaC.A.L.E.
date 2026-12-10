import "../styles/request-content-screen.css";
import StringsCale from "../constants/strings.js";
import { useState } from "react";
import {
  ListContainerCale,
  ListRowContainerCale,
  ListHeaderCale,
  ListRowCale,
  IconButtonCale,
  SearchBarCale,
  SearchBarContainerCale,
  SearchIconCale,
  Navbuttons,
  ButtonReleaseCale
} from "../styled_components/styled_components.js";
import AcceptRequestModal from "../modals/AcceptRequestModal.jsx";
import DeleteStudentModal from "../modals/DeleteStudentModal.jsx";
import RejectRequestModal from "../modals/RejectRequestModal.jsx";
import ShowRejectionMessage from "../modals/ShowRejectionMessage.jsx";
import ReleasedStudentListModal from "../modals/ReleasedStudentListModal";
import { useShowStudentList } from "../hooks/useShowStudentList.js";
import ViewPDF from "../modals/ViewPDFModal";

function RequestsContent() {
  const strings = StringsCale();
  const [activeModal, setActiveModal] = useState(null);
  const [selectedStudentId, setSelectedStudentId] = useState(null);
  const [studentListView, setStudentListView] = useState("registered");
  const [releasingStudentId, setReleasingStudentId] = useState(null);
  const [releaseError, setReleaseError] = useState("");
  const [reincorporatingStudentId, setReincorporatingStudentId] = useState(null);
  const [reincorporateError, setReincorporateError] = useState("");

  const { students, isLoading, error, refreshStudents } = useShowStudentList();

  const [search, setSearch] = useState('');

  const handleSearch = (event) => {
    setSearch(event.target.value);
  };

  const normalizedSearch = search.trim().toLocaleLowerCase();
  const registeredStudents = students.filter((student) => student.status === "autorizado");
  const releasedStudents = students.filter((student) => student.status === "liberado");
  const strugglingStudents = students.filter(
    (student) => student.status === "rezagado",
  );
  const registrationRequests = students.filter(
    (student) =>
      student.status === "no autorizado" || student.status === "rechazado",
  );
  const visibleStudents =
    studentListView === "registered" ? registeredStudents : strugglingStudents;

  const filteredStudents = visibleStudents.filter((student) =>
    [student.name, student.lastName, student.accountNumber]
      .join(" ")
      .toLocaleLowerCase()
      .includes(normalizedSearch),
  );

  const handleReleaseStudent = async (studentId) => {
    setReleaseError("");
    setReincorporateError("");
    setReleasingStudentId(studentId);

    try {
      const response = await fetch(`/api/alumnos/${studentId}/estado`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ estado: "liberado" }),
      });
      const result = await response.json();

      if (!response.ok || result.ok !== true) {
        throw new Error(
          result.message || result.error || "No se pudo liberar al alumno.",
        );
      }

      refreshStudents();
    } catch (requestError) {
      setReleaseError(
        requestError instanceof Error
          ? requestError.message
          : "No se pudo liberar al alumno.",
      );
    } finally {
      setReleasingStudentId(null);
    }
  };

  const handleReincorporateStudent = async (studentId) => {
    setReleaseError("");
    setReincorporateError("");
    setReincorporatingStudentId(studentId);

    try {
      const response = await fetch(`/api/alumnos/${studentId}/estado`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ estado: "autorizado" }),
      });
      const result = await response.json();

      if (!response.ok || result.ok !== true) {
        throw new Error(
          result.message || result.error || "No se pudo reincorporar al alumno.",
        );
      }

      refreshStudents();
    } catch (requestError) {
      setReincorporateError(
        requestError instanceof Error
          ? requestError.message
          : "No se pudo reincorporar al alumno.",
      );
    } finally {
      setReincorporatingStudentId(null);
    }
  };

  return (
    <section className="requests-content">
      <div className="request-list">
        <h2 className="list-title">{strings.titleRequests}</h2>
        <ListContainerCale className="request-table">
          <ListHeaderCale>
            <span>{strings.placeHolderStudentName}</span>
            <span>{strings.placeHolderStudentLastName}</span>
            <span>{strings.placeHolderStudentAge}</span>
            <span>{strings.placeHolderStudentAccountNumber}</span>
            <span>{strings.placeHolderStudentLevel}</span>
            <span>{strings.columnEmail}</span>
            <span>{strings.placeHolderStudentModal}</span>
            <span>{strings.columnPhone}</span>
            <span>{strings.columnProof}</span>
            <span>{strings.columnAdmission}</span>
          </ListHeaderCale>
          <ListRowContainerCale className="request-table-rows">
            {isLoading && <p role="status">Cargando solicitudes...</p>}
            {!isLoading && error && <p role="alert">{error}</p>}
            {!isLoading && !error && registrationRequests.length === 0 && (
              <p>No hay solicitudes por revisar.</p>
            )}
            {!isLoading && !error && registrationRequests.map((student) => (
              <ListRowCale key={student.id} className="request-row">
                <span data-label={strings.placeHolderStudentName}>{student.name}</span>
                <span data-label={strings.placeHolderStudentLastName}>{student.lastName}</span>
                <span data-label={strings.placeHolderStudentAge}>{student.age}</span>
                <span data-label={strings.placeHolderStudentAccountNumber}>{student.accountNumber}</span>
                <span data-label={strings.placeHolderStudentLevel}>{student.level}</span>
                <span data-label={strings.columnEmail}>{student.email}</span>
                <span data-label={strings.placeHolderStudentModal}>{student.modality}</span>
                <span data-label={strings.columnPhone}>+{student.phone_number}</span>
                <div className="comprobante" data-label={strings.columnProof}>
                  <span>
                    {student.hasReceipt
                      ? "Comprobante de inscripción"
                      : "Sin comprobante"}
                  </span>
                  <div className="comprobante-iconos">
                    {student.hasReceipt && (
                      <span
                        className="material-symbols-outlined icono-abrir"
                        role="button"
                        tabIndex={0}
                        aria-label={`Ver comprobante de ${student.name} ${student.lastName}`}
                        onClick={() => {
                          setSelectedStudentId(student.id);
                          setActiveModal("viewPDF");
                        }}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            setSelectedStudentId(student.id);
                            setActiveModal("viewPDF");
                          }
                        }}
                      >
                        arrow_outward
                      </span>
                    )}
                  </div>
                </div>
                <div className="acciones" data-label={strings.columnAdmission}>
                  {student.status === "rechazado" && (
                    <div className="denied-status">
                      <span className="request-status">
                        Rechazado:
                      </span>
                      <span className="material-symbols-outlined ver-motivo"
                        onClick={() => {
                          setSelectedStudentId(student.id);
                          setActiveModal("showRejectionMessage");
                        }
                        }
                      >
                        live_help
                      </span>
                    </div>
                  )}
                  <div className="request-actions">
                    <IconButtonCale
                      className="btn-rechazar"
                      aria-label="Rechazar solicitud"
                      onClick={() => {
                        setSelectedStudentId(student.id);
                        setActiveModal("reject");
                      }}
                    >
                      <span className="material-symbols-outlined actions-icons">close</span>
                    </IconButtonCale>
                    <IconButtonCale
                      className="btn-aceptar"
                      aria-label="Aceptar solicitud"
                      onClick={() => {
                        setSelectedStudentId(student.id);
                        setActiveModal("accept");
                      }}>
                      <span className="material-symbols-outlined actions-icons">check</span>
                    </IconButtonCale>
                  </div>
                </div>
              </ListRowCale>
            ))}
          </ListRowContainerCale>
        </ListContainerCale>
      </div>

      <article className="student-list">
        <div className="list-top">
          <div>
            <h2 className="list-title">
              {studentListView === "registered"
                ? strings.titleRegisteredStudents
                : strings.titleStrugglingStudents}
            </h2>

            <Navbuttons
              type="button"
              className="btn-registered-students"
              $active={studentListView === "registered"}
              aria-pressed={studentListView === "registered"}
              onClick={() => setStudentListView("registered")}
            >
              {strings.btnRegisteredStudents}
            </Navbuttons>
            <Navbuttons
              type="button"
              className="btn-struggling-students"
              $active={studentListView === "struggling"}
              aria-pressed={studentListView === "struggling"}
              onClick={() => setStudentListView("struggling")}
            >
              {strings.btnStrugglingStudents}
            </Navbuttons>
          </div>
          <SearchBarContainerCale>
            <SearchIconCale className="material-symbols-outlined" aria-hidden="true">search</SearchIconCale>
            <SearchBarCale type="text" onChange={handleSearch} placeholder={strings.searchStudent} />
          </SearchBarContainerCale>
        </div>
        <ListContainerCale className="request-table">
          {(releaseError || reincorporateError) && (
            <p role="alert">{releaseError || reincorporateError}</p>
          )}
          <ListHeaderCale>
            <span>{strings.placeHolderStudentName}</span>
            <span>{strings.placeHolderStudentLastName}</span>
            <span>{strings.placeHolderStudentAccountNumber}</span>
            {studentListView === "registered" && (
              <>
                <ButtonReleaseCale
                  aria-label="Mostrar lista de alumnos liberados"
                  onClick={() => setActiveModal("released")}
                >
                  {strings.btnShowReleasedStudentsListCale}
                </ButtonReleaseCale>
                <span className="delete-student-label">Descartar</span>
              </>
            )}
          </ListHeaderCale>
          <ListRowContainerCale className="request-table-rows">
            {isLoading && <p role="status">Cargando alumnos...</p>}
            {!isLoading && error && <p role="alert">{error}</p>}
            {!isLoading && !error && visibleStudents.length === 0 && (
              <p>
                {studentListView === "registered"
                  ? "No hay alumnos registrados."
                  : "No hay alumnos rezagados."}
              </p>
            )}
            {!isLoading && !error && visibleStudents.length > 0 && filteredStudents.length === 0 && (
              <p>No se encontraron alumnos con esa búsqueda.</p>
            )}
            {!isLoading && !error && filteredStudents.map((student) => (
              <ListRowCale key={student.id} className="student-row">
                <span data-label={strings.placeHolderStudentName}>{student.name}</span>
                <span data-label={strings.placeHolderStudentLastName}>{student.lastName}</span>
                <span data-label={strings.placeHolderStudentAccountNumber}>{student.accountNumber}</span>
                <div
                  className="release-cell"
                  data-label={
                    studentListView === "struggling"
                      ? strings.btnReincorporateStudentCale
                      : strings.btnReleasedStudentCale
                  }
                >
                  <ButtonReleaseCale
                    className="btn-release"
                    type="button"
                    disabled={
                      (studentListView === "registered" &&
                        releasingStudentId !== null) ||
                      (studentListView === "struggling" &&
                        reincorporatingStudentId !== null)
                    }
                    onClick={() => {
                      if (studentListView === "registered") {
                        handleReleaseStudent(student.id);
                      } else {
                        handleReincorporateStudent(student.id);
                      }
                    }}
                  >
                    {studentListView === "struggling"
                      ? reincorporatingStudentId === student.id
                        ? "Reincorporando..."
                        : strings.btnReincorporateStudentCale
                      : releasingStudentId === student.id
                        ? "Liberando..."
                        : strings.btnReleasedStudentCale}
                  </ButtonReleaseCale>
                </div>
                {studentListView === "registered" && (
                  <div className="acciones" data-label="Acciones">
                    <IconButtonCale
                      className="btn-rechazar"
                      aria-label="Mover alumno a rezagados"
                      onClick={() => {
                        setSelectedStudentId(student.id);
                        setActiveModal("delete");
                      }}
                    >
                      <span className="material-symbols-outlined actions-icons">remove</span>
                    </IconButtonCale>
                  </div>
                )}
              </ListRowCale>
            ))}
          </ListRowContainerCale>
        </ListContainerCale>
        {activeModal === "accept" && (
          <AcceptRequestModal
            studentId={selectedStudentId}
            onClose={() => setActiveModal(null)}
            onAccepted={() => {
              refreshStudents();
              setActiveModal(null);
            }}
          />
        )}
        {activeModal === "reject" && (
          <RejectRequestModal
            studentId={selectedStudentId}
            onClose={() => setActiveModal(null)}
            onRejected={() => {
              refreshStudents();
              setActiveModal(null);
            }}
          />
        )}
        {activeModal === "delete" && (
          <DeleteStudentModal
            studentId={selectedStudentId}
            onClose={() => setActiveModal(null)}
            onMoved={() => {
              refreshStudents();
              setActiveModal(null);
              setSelectedStudentId(null);
            }}
          />
        )}
        {activeModal === "viewPDF" && (
          <ViewPDF
            studentId={selectedStudentId}
            onClose={() => setActiveModal(null)}
          />
        )}
        {activeModal === "showRejectionMessage" && (
          <ShowRejectionMessage
            rejectionMessage={students.find(student => student.id === selectedStudentId)?.rejectionReason || "No se proporcionó un motivo de rechazo."}
            onClose={() => setActiveModal(null)}
          />
        )}
        {activeModal === "released" && (
          <ReleasedStudentListModal
            students={releasedStudents}
            onClose={() => setActiveModal(null)}
            onReturned={refreshStudents}
          />
        )}
      </article>
    </section>
  );
}

export default RequestsContent;