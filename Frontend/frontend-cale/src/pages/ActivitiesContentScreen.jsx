import "../styles/activities-content-screen.css";
import { useEffect, useState } from "react";
import {
  SearchBarCale,
  SearchBarContainerCale,
  SearchIconCale,
  ListContainerCale,
  ListRowContainerCale,
  ListHeaderCale,
  ListRowCale,
  ButtonCale,
  IconButtonCale,
  DeleteActivityButton,
  ModifyActivity,
  ProgressContainer,
  ProgressBar,
  InputSelectCale,
  CardView,
  StatusCircleCale,
  Navbuttons
} from "../styled_components/styled_components";
import { useSetHoursRequired } from "../hooks/useSetHoursRequired";
import { useShowStudentList } from "../hooks/useShowStudentList";
import { useAdminActivitiesList } from "../hooks/useAdminActivitiesList";
import StringsCale from "../constants/strings";
import DeleteActivityModal from "../modals/DeleteActivityModal";
import CreateActivitiesModal from "../modals/CreatesActivitiesModal";
import ModifyActivityModal from "../modals/ModifyActivityModal";

import { useListStudentSelect } from "../hooks/useListStudentSelect";
import ViewPDF from "../modals/ViewPDFModal";
import { href } from "react-router-dom";

function getReviewStatus(delivery) {
  if (!delivery?.referencia_minio?.trim()) {
    return "sin-entregar";
  }

  const status = (delivery.estado_revision || "").toLocaleLowerCase();
  if (status === "autorizado") {
    return "autorizado";
  }
  if (status === "rechazado") {
    return "rechazado";
  }
  return "entregado";
}

function ReviewStatusControl({ delivery, isSaving, onReview }) {
  const [isOpen, setIsOpen] = useState(false);
  const status = getReviewStatus(delivery);
  const canReview = Boolean(delivery?.id_evidencia && delivery.referencia_minio?.trim());
  const statusLabel = {
    "sin-entregar": "Sin entregar",
    autorizado: "Autorizado",
    entregado: "En revisión",
    rechazado: "Rechazado",
  }[status];

  return (
    <div
      className="review-control"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setIsOpen(false);
        }
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          setIsOpen(false);
        }
      }}
    >
      <span
        className={`review-status-label status-${status}`}
        aria-label={`Estado: ${statusLabel}`}
        title={statusLabel}
      >
        {statusLabel}
      </span>
      <button
        type="button"
        className="review-toggle"
        aria-label="Revisar evidencia"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        disabled={!canReview || isSaving}
        onClick={() => setIsOpen((open) => !open)}
      >
        <span className="material-symbols-outlined" aria-hidden="true">
          arrow_drop_down
        </span>
      </button>
      {isOpen && canReview && (
        <div className="review-menu" role="menu">
          <p className="review-menu-heading">ADMIN - REVISAR EVIDENCIA</p>
          <button
            type="button"
            className="review-option"
            role="menuitem"
            onClick={() => {
              setIsOpen(false);
              onReview("autorizado");
            }}
          >
            <StatusCircleCale className="autorizado" aria-hidden="true" />
            <span>Autorizar</span>
          </button>
          <button
            type="button"
            className="review-option"
            role="menuitem"
            onClick={() => {
              setIsOpen(false);
              onReview("rechazado");
            }}
          >
            <StatusCircleCale className="rechazado" aria-hidden="true" />
            <span>Rechazar</span>
          </button>
        </div>
      )}
    </div>
  );
}

function ActivitiesContent() {
  const strings = StringsCale();
  const [activeModal, setActiveModal] = useState(null);
  const [selectedPdf, setSelectedPdf] = useState(null);
  const [editingActivity, setEditingActivity] = useState(null);
  const { hourOptions } = useSetHoursRequired();
  const [showCreateActivityModal, setCreateActivityModal] = useState(false);
  const {
    selectedStudentId,
    handleSelectStudent,
    isStudentSelected,
  } = useListStudentSelect();

  const [activitiesView, setActivitiesView] = useState("admin");

  const { students, isLoading, error } = useShowStudentList();
  const [studentDetailsState, setStudentDetailsState] = useState({
    studentId: null,
    data: null,
    error: "",
  });
  const [reviewingEvidenceId, setReviewingEvidenceId] = useState(null);
  const [reviewError, setReviewError] = useState(null);
  const {
    activities,
    isLoading: isLoadingActivities,
    error: activitiesError,
    createActivity,
    updateActivity,
  } = useAdminActivitiesList();

  const [search, setSearch] = useState("");

  const openPdf = (source, title) => {
    if (!source) {
      return;
    }

    setSelectedPdf({ source, title });
    setActiveModal("viewPDF");
  };

  const openModifyActivity = (activity) => {
    setEditingActivity(activity);
    setActiveModal("modifyActivity");
  };

  const closeModifyActivity = () => {
    setEditingActivity(null);
    setActiveModal(null);
  };

  const handleSearch = (event) => {
    setSearch(event.target.value);
  };

  const normalizedSearch = search.trim().toLocaleLowerCase();
  const authorizedStudents = students.filter(
    (student) => student.status === "autorizado",
  );
  const filteredStudents = authorizedStudents.filter((student) =>
    [student.name, student.lastName, student.accountNumber, student.level]
      .join(" ")
      .toLocaleLowerCase()
      .includes(normalizedSearch),
  );
  const selectedStudent = students.find(
    (student) => student.id === selectedStudentId,
  );
  const selectedStudentDetails =
    studentDetailsState.studentId === selectedStudentId
      ? studentDetailsState.data
      : null;
  const studentDetailsError =
    studentDetailsState.studentId === selectedStudentId
      ? studentDetailsState.error
      : "";
  const isLoadingStudentDetails =
    selectedStudentId !== null &&
    studentDetailsState.studentId !== selectedStudentId &&
    !studentDetailsError;
  const adminActivityIds = new Set(
    activities.map((activity) => String(activity.id)),
  );
  const submittedEvidenceCount = new Set(
    (selectedStudentDetails?.entregas || [])
      .filter(
        (delivery) =>
          delivery.referencia_minio?.trim() &&
          adminActivityIds.has(String(delivery.id_actividad)),
      )
      .map((delivery) => String(delivery.id_actividad)),
  ).size;
  const studentProgress = activities.length
    ? Math.round((submittedEvidenceCount / activities.length) * 100)
    : 0;

  useEffect(() => {
    if (selectedStudentId === null) {
      return undefined;
    }

    const controller = new AbortController();

    async function fetchSelectedStudentDetails() {
      try {
        const response = await fetch(
          `/api/alumnos/${encodeURIComponent(selectedStudentId)}`,
          { signal: controller.signal },
        );
        const result = await response.json();

        if (
          !response.ok ||
          result.ok !== true ||
          !result.data ||
          !Array.isArray(result.data.entregas)
        ) {
          throw new Error(
            result.error ||
            result.message ||
            "No se pudo cargar el progreso del alumno.",
          );
        }

        setStudentDetailsState({
          studentId: selectedStudentId,
          data: result.data,
          error: "",
        });
      } catch (requestError) {
        if (!controller.signal.aborted) {
          setStudentDetailsState({
            studentId: selectedStudentId,
            data: null,
            error:
              requestError instanceof Error
                ? requestError.message
                : "No se pudo cargar el progreso del alumno.",
          });
        }
      }
    }

    fetchSelectedStudentDetails();
    return () => controller.abort();
  }, [selectedStudentId]);

  const handleReviewDelivery = async (delivery, estado) => {
    setReviewError(null);
    setReviewingEvidenceId(delivery.id_evidencia);

    try {
      const response = await fetch(
        `/api/actividades-alumno/evaluar/${encodeURIComponent(
          delivery.id_evidencia,
        )}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ estado_revision: estado }),
        },
      );
      const result = await response.json();

      if (!response.ok || result.ok !== true || !result.data) {
        throw new Error(
          result.error || result.message || "No se pudo guardar la revisión.",
        );
      }

      setStudentDetailsState((current) => {
        if (current.studentId !== selectedStudentId || !current.data) {
          return current;
        }

        return {
          ...current,
          data: {
            ...current.data,
            entregas: current.data.entregas.map((currentDelivery) =>
              currentDelivery.id_evidencia === delivery.id_evidencia
                ? result.data
                : currentDelivery,
            ),
          },
        };
      });
    } catch (requestError) {
      setReviewError({
        evidenceId: delivery.id_evidencia,
        message:
          requestError instanceof Error
            ? requestError.message
            : "No se pudo guardar la revisión.",
      });
    } finally {
      setReviewingEvidenceId(null);
    }
  };

  return (
    <section className="layout-screen">
      <article className="student-list">
        <div className="student-list-head">
          <h2>{strings.titleStudentsList}</h2>
          <SearchBarContainerCale>
            <SearchIconCale
              className="material-symbols-outlined"
              aria-hidden="true"
            >
              search
            </SearchIconCale>
            <SearchBarCale
              type="text"
              placeholder={strings.searchStudent}
              onChange={handleSearch}
            ></SearchBarCale>
          </SearchBarContainerCale>
        </div>
        <ListContainerCale className="table-container">
          <ListHeaderCale className="students-header">
            <span>{strings.placeHolderStudentName}</span>
            <span>{strings.placeHolderStudentLastName}</span>
            <span>{strings.placeHolderStudentAccountNumber}</span>
            <span>{strings.placeHolderStudentLevel}</span>
            <span>{strings.placeHolderStudentActivitiesProgress}</span>
            <span>{strings.placeHolderStudentHoursProgress}</span>
          </ListHeaderCale>
          <ListRowContainerCale className="table-rows">
            {isLoading && <p role="status">Cargando alumnos...</p>}
            {!isLoading && error && <p role="alert">{error}</p>}
            {!isLoading && !error && filteredStudents.length === 0 && (
              <p>
                {authorizedStudents.length === 0
                  ? "No hay alumnos autorizados."
                  : "No se encontraron alumnos con esa búsqueda."}
              </p>
            )}
            {!isLoading && !error && filteredStudents.map((student) => {
              const selected = isStudentSelected(student.id);
              return (
                <ListRowCale
                  className="students-row"
                  key={student.id}
                  $isSelected={selected}
                  onClick={() => handleSelectStudent(student.id)}
                >
                  <span data-label={strings.placeHolderStudentName}>
                    {student.name}
                  </span>
                  <span data-label={strings.placeHolderStudentLastName}>
                    {student.lastName}
                  </span>
                  <span data-label={strings.placeHolderStudentAccountNumber}>
                    {student.accountNumber}
                  </span>
                  <span data-label={strings.placeHolderStudentLevel}>
                    {student.level}
                  </span>
                  {student.progress === null || student.progress === undefined ? (
                    <span role="alert">Progreso no disponible</span>
                  ) : (
                    <div
                      className="progress-layout"
                      data-label={strings.placeHolderStudentActivitiesProgress}
                    >
                      <span>{student.progress}%</span>
                      <ProgressContainer>
                        <ProgressBar progress={student.progress} />
                      </ProgressContainer>
                    </div>
                  )}
                  <span data-label={strings.placeHolderStudentHoursProgress}>
                    {student.hours === null || student.hours === undefined
                      ? (
                        <span role="alert">Horas no disponibles</span>
                      ) : (
                        `${student.hours}h/20h`
                      )}
                  </span>
                </ListRowCale>
              );
            })}
          </ListRowContainerCale>
        </ListContainerCale>
      </article>

      <article className="activities-list">
        <div className="activities-list-head">
          <h2>{strings.titleActivitiesList}</h2>
          <div>
            <Navbuttons
              type="button"
              className="btn-actividades-admin"
              $active={activitiesView === "admin"}
              aria-pressed={activitiesView === "admin"}
              onClick={() => setActivitiesView("admin")}
            >
              {strings.btnActAdmin}
            </Navbuttons>
            <Navbuttons
              type="button"
              className="btn-actividades-alumno"
              $active={activitiesView === "student"}
              aria-pressed={activitiesView === "student"}
              onClick={() => setActivitiesView("student")}
            >
              {strings.btnActStudent}
            </Navbuttons>
          </div>
        </div>
        <div
          className={`dinamic-list-div ${activitiesView === "student" && selectedStudent
            ? "has-student-summary"
            : ""
            }`}
        >
          {activitiesView === "student" && selectedStudent && (
            <div className="student-summary">
              <CardView>
                <div>
                  <h2>{selectedStudent.name} {selectedStudent.lastName}</h2>
                  <h4>{selectedStudent.accountNumber}</h4>
                </div>
              </CardView>
              <CardView>
                <div>
                  <h3>Progreso de Actividades</h3>
                  {(isLoadingStudentDetails || isLoadingActivities) && (
                    <span role="status">Cargando progreso...</span>
                  )}
                  {!isLoadingStudentDetails && studentDetailsError && (
                    <span role="alert">{studentDetailsError}</span>
                  )}
                  {!isLoadingActivities && activitiesError && (
                    <span role="alert">{activitiesError}</span>
                  )}
                  {!isLoadingStudentDetails &&
                    !isLoadingActivities &&
                    !studentDetailsError &&
                    !activitiesError && (
                      <>
                        <span>{studentProgress}%</span>
                        <ProgressContainer>
                          <ProgressBar progress={studentProgress} />
                        </ProgressContainer>
                      </>
                    )}
                </div>
              </CardView>
            </div>
          )}
          {activitiesView === "student" && (
            <ListContainerCale className="activities-table">
              <ListHeaderCale>
                <span>{strings.placeHolderActivityName}</span>
                <span>{strings.placeHolderActivityRequiredHours}</span>
                <span>
                  {strings.placeHolderActivityresourcesRequiredForTheActivity}
                </span>
                <span>{strings.headerStudentEvidence}</span>
                <span className="student-review-label">{strings.headerStudentReview}</span>
              </ListHeaderCale>
              <ListRowContainerCale className="activity-rows">
                {selectedStudentId === null && (
                  <p role="status">
                    No hay alumnos seleccionados. Haga clic en un alumno dentro de la lista para ver sus actividades.
                  </p>
                )}
                {selectedStudentId !== null && isLoadingActivities && (
                  <p role="status">Cargando actividades...</p>
                )}
                {selectedStudentId !== null &&
                  !isLoadingActivities &&
                  activitiesError && (
                    <p role="alert">{activitiesError}</p>
                  )}
                {selectedStudentId !== null &&
                  !isLoadingActivities &&
                  !activitiesError &&
                  activities.length === 0 && (
                    <p>No hay actividades disponibles.</p>
                  )}
                {selectedStudentId !== null &&
                  !isLoadingActivities &&
                  !activitiesError &&
                  activities.map((activity) => {
                    const delivery = selectedStudentDetails?.entregas?.find(
                      (studentDelivery) =>
                        String(studentDelivery.id_actividad) ===
                        String(activity.id),
                    );

                    return (
                      <ListRowCale key={activity.id} className="activities-row">
                        <span data-label={strings.placeHolderActivityName}>
                          {activity.name}
                        </span>
                        <div
                          className="required-hours-select"
                          data-label={strings.placeHolderActivityRequiredHours}
                        >
                          <InputSelectCale
                            className="required-hours"
                            defaultValue={String(activity.requiredHours)}
                          >
                            {hourOptions.map((option) => (
                              <option key={option.value} value={option.value}>
                                {option.label}
                              </option>
                            ))}
                          </InputSelectCale>
                          <span
                            className="material-symbols-outlined"
                            aria-hidden="true"
                          >
                            arrow_drop_down
                          </span>
                        </div>
                        <div
                          className="modify-activity"
                          data-label={
                            strings.placeHolderActivityresourcesRequiredForTheActivity
                          }
                        >
                          <div className="view-activity">
                            <span className="resource-type">
                              {activity.resource
                                ? "Archivo PDF adjunto"
                                : activity.link || "Sin recurso adjunto"}
                            </span>
                            {activity.resource && (
                              <span
                                className="material-symbols-outlined btn-link-activity"
                                aria-label="Ver recurso de actividad"
                                onClick={() =>
                                  openPdf(
                                    `/api/actividades-admin/${encodeURIComponent(activity.id)}/pdf`,
                                    "Visualizar recurso de actividad",
                                  )
                                }
                              >
                                arrow_outward
                              </span>
                            )}
                          </div>
                          <div className="btn-modify-activity">
                            <ModifyActivity
                              className="btn-modify"
                              aria-label="Modificar actividad"
                              onClick={() => openModifyActivity(activity)}
                            >
                              {strings.btnmodifyActivity}
                            </ModifyActivity>
                          </div>
                        </div>
                        <div
                          className="modify-activity"
                          data-label={strings.headerStudentEvidence}
                        >
                          <div className="view-activity">
                            <span className="resource-type">
                              {delivery?.referencia_minio?.trim()
                                ? "Evidencia adjunta"
                                : "Sin evidencia adjunta"}
                            </span>
                            {delivery?.referencia_minio?.trim() && (
                              <button
                                type="button"
                                className="material-symbols-outlined btn-link-activity"
                                aria-label="Ver evidencia del alumno"
                                onClick={() =>
                                  openPdf(
                                    delivery.referencia_minio,
                                    "Evidencia de alumno",
                                  )
                                }
                              >
                                arrow_outward
                              </button>
                            )}
                          </div>
                        </div>
                        <div className="actions-activity" data-label="Acciones">
                          <div className="review-control-cell">
                            <ReviewStatusControl
                              delivery={delivery}
                              isSaving={reviewingEvidenceId !== null}
                              onReview={(status) =>
                                handleReviewDelivery(delivery, status)
                              }
                            />
                            {reviewError &&
                              delivery &&
                              reviewError.evidenceId ===
                              delivery.id_evidencia && (
                                <span className="review-error" role="alert">
                                  {reviewError.message}
                                </span>
                              )}
                          </div>
                        </div>
                      </ListRowCale>
                    );
                  })}
              </ListRowContainerCale>
            </ListContainerCale>
          )
          }
          {activitiesView === "admin" && (

            <ListContainerCale className="activities-table">
              <ListHeaderCale>
                <span>{strings.placeHolderActivityName}</span>
                <span>{strings.placeHolderActivityRequiredHours}</span>
                <span>
                  {strings.placeHolderActivityresourcesRequiredForTheActivity}
                </span>
                <ButtonCale
                  className="make-activity"
                  onClick={() => setActiveModal('createActivity')}
                >
                  {strings.makeActivity}
                </ButtonCale>
              </ListHeaderCale>
              <ListRowContainerCale className="activity-rows">
                {isLoadingActivities && (
                  <p role="status">Cargando actividades...</p>
                )}
                {!isLoadingActivities && activitiesError && (
                  <p role="alert">{activitiesError}</p>
                )}
                {!isLoadingActivities &&
                  !activitiesError &&
                  activities.length === 0 && (
                    <p>No hay actividades disponibles.</p>
                  )}
                {!isLoadingActivities &&
                  !activitiesError &&
                  activities.map((activity) => (
                    <ListRowCale key={activity.id} className="activities-row">
                      <span data-label={strings.placeHolderActivityName}>
                        {activity.name}
                      </span>
                      <div
                        className="required-hours-select"
                        data-label={strings.placeHolderActivityRequiredHours}
                      >
                        <InputSelectCale
                          className="required-hours"
                          defaultValue={String(activity.requiredHours)}
                        >
                          {hourOptions.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </InputSelectCale>
                        <span
                          className="material-symbols-outlined"
                          aria-hidden="true"
                        >
                          arrow_drop_down
                        </span>
                      </div>
                      <div
                        className="modify-activity"
                        data-label={
                          strings.placeHolderActivityresourcesRequiredForTheActivity
                        }
                      >
                        <div className="view-activity">
                          <span className="resource-type">
                            {activity.resource || activity.link
                              ? "Recurso de actividad adjunto"
                              : "Sin recurso adjunto"}
                          </span>
                          {activity.resource && (
                            <button
                              type="button"
                              className="material-symbols-outlined btn-link-activity"
                              aria-label="Ver recurso de actividad"
                              onClick={() =>
                                openPdf(
                                  `/api/actividades-admin/${encodeURIComponent(activity.id)}/pdf`,
                                  "Visualizar recurso de actividad",
                                )
                              }
                            >
                              arrow_outward
                            </button>
                          )}
                          {activity.link && (
                            <a
                              type="button"
                              className="material-symbols-outlined btn-link-activity"
                              aria-label="Ver recurso de actividad"
                              href={activity.link}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              link
                            </a>
                          )}
                        </div>
                        <div className="btn-modify-activity">
                          <ModifyActivity
                            className="btn-modify"
                            aria-label="Modificar actividad"
                            onClick={() => openModifyActivity(activity)}
                          >
                            {strings.btnmodifyActivity}
                          </ModifyActivity>
                        </div>
                      </div>
                      <div className="actions-activity" data-label="Acciones">
                        <IconButtonCale
                          aria-label="Eliminar actividad"
                          className="btn-disable"
                          onClick={() => setActiveModal("delete")}
                        >
                          <span className="material-symbols-outlined actions-icons">
                            close
                          </span>
                        </IconButtonCale>
                      </div>
                    </ListRowCale>
                  ))}
              </ListRowContainerCale>
            </ListContainerCale>
          )
          }
        </div>
      </article>
      {activeModal === 'createActivity' && (
        <CreateActivitiesModal
          onClose={() => setActiveModal(null)}
          onCreate={createActivity}
        />
      )}
      {activeModal === "modifyActivity" && editingActivity && (
        <ModifyActivityModal
          activity={editingActivity}
          onClose={closeModifyActivity}
          onUpdate={updateActivity}
        />
      )}
      {activeModal === "delete" && (
        <DeleteActivityModal onClose={() => setActiveModal(null)} />
      )}
      {activeModal === "viewPDF" && (
        <ViewPDF
          source={selectedPdf?.source}
          title={selectedPdf?.title}
          onClose={() => setActiveModal(null)}
        />
      )}
    </section>
  );
}

export default ActivitiesContent;
