import StringsCale from "../constants/strings"
import { useState } from "react";
import {
    ModalOverlayCale,
    ModalCardCale,
    ListContainerCale,
    ListRowContainerCale,
    ListHeaderCale,
    ListRowCale,
    SearchBarCale,
    SearchBarContainerCale,
    SearchIconCale
} from "../styled_components/styled_components.js"

function ReleasedStudentListModal({ students, onClose, onReturned }) {
    const strings = StringsCale();
    const [search, setSearch] = useState('');
    const [returningStudentId, setReturningStudentId] = useState(null);
    const [error, setError] = useState("");

    const handleSearch = (event) => {
        setSearch(event.target.value);
    };

    const normalizedSearch = search.trim().toLocaleLowerCase();
    const filteredStudents = students.filter((student) =>
        [student.name, student.lastName, student.accountNumber, student.releaseDate]
            .join(" ")
            .toLocaleLowerCase()
            .includes(normalizedSearch),
    );

    const handleReturnStudent = async (studentId) => {
        setError("");
        setReturningStudentId(studentId);

        try {
            const response = await fetch(`/api/alumnos/${studentId}/estado`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ estado: "autorizado" }),
            });
            const result = await response.json();

            if (!response.ok || result.ok !== true) {
                throw new Error(
                    result.message || result.error || "No se pudo regresar al alumno.",
                );
            }

            onReturned();
        } catch (requestError) {
            setError(
                requestError instanceof Error
                    ? requestError.message
                    : "No se pudo regresar al alumno.",
            );
        } finally {
            setReturningStudentId(null);
        }
    };

      return (
        <ModalOverlayCale onClick={onClose}>
              <ModalCardCale
                  className="released-students-modal"
                  onClick={(e) => e.stopPropagation()}
              >
                      <div className="list-top">
                          <h3 className="list-title">{strings.titleReleasedStudentsList}</h3>
                          <SearchBarContainerCale className="search-bar-modal">
                              <SearchIconCale className="material-symbols-outlined" aria-hidden="true">search</SearchIconCale>
                              <SearchBarCale onChange={handleSearch} type="text" placeholder={strings.searchStudent}/>
                          </SearchBarContainerCale>
                      </div>
                      <ListContainerCale className="request-table">
                          <ListHeaderCale>
                              <span>{strings.placeHolderStudentName}</span>
                              <span>{strings.placeHolderStudentLastName}</span>
                              <span>{strings.placeHolderStudentAccountNumber}</span>
                              <span>{strings.placeHolderStudentReleaseDate}</span>
                              <span>Acción</span>
                          </ListHeaderCale>
                          <ListRowContainerCale className="request-table-rows">
                              {error && <p role="alert">{error}</p>}
                              {filteredStudents.map((student) => (
                                  <ListRowCale key={student.id}>
                                      <span data-label={strings.placeHolderStudentName}>{student.name}</span>
                                      <span data-label={strings.placeHolderStudentLastName}>{student.lastName}</span>
                                      <span data-label={strings.placeHolderStudentAccountNumber}>{student.accountNumber}</span>
                                      <span data-label={strings.placeHolderStudentReleaseDate}>{student.releaseDate}</span>
                                      <button
                                          className="btn-return-student"
                                          type="button"
                                          onClick={() => handleReturnStudent(student.id)}
                                          disabled={returningStudentId !== null}
                                      >
                                          {returningStudentId === student.id
                                              ? "Regresando..."
                                              : "Regresar"}
                                      </button>
                                  </ListRowCale>
                                ))}
                              {filteredStudents.length === 0 && (
                                  <p>
                                      {students.length === 0
                                          ? "No hay alumnos liberados."
                                          : "No se encontraron alumnos con esa búsqueda."}
                                  </p>
                              )}
                          </ListRowContainerCale>
                      </ListContainerCale>
              </ModalCardCale>
        </ModalOverlayCale>
    )
}

export default ReleasedStudentListModal;