import { useState } from "react";
import { useNavigate } from "react-router-dom";
import StringsCale from "../constants/strings.js";
import {
  HeaderLoginCale,
  ToggleButtonContainer,
  InputToggleButton,
  LabelToggleButton,
  InputFormCale,
  ButtonCale,
  CardView,
} from "../styled_components/styled_components.js";
import {
  RhomboidContent,
  RhomboidWithUasLogos,
  UasLogos,
} from "../styled_components/specific-styled-components.js";
import logouas from "../assets/logo_uas.png";
import logocvf from "../assets/CVF_2029_SF.png";
import logocei from "../assets/Logo_CEI_SF.png";
import logocale from "../assets/LOGO_CALE.png";
import { Link } from "react-router-dom";
import "../styles/login-screen.css";

function LogIn() {
  const strings = StringsCale();
  const navigate = useNavigate();
  const [loginRole, setLoginRole] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isAdminLogin = loginRole === "administrador";

  const handleRoleChange = (event) => {
    const nextRole = event.target.value;
    setLoginRole(nextRole);
    if (nextRole !== "administrador") {
      setIdentifier((prev) => prev.replace(/\D/g, "").slice(0, 8));
    }
    if (error) {
      setError("");
    }
  };

  const handleIdentifierChange = (event) => {
    const { value } = event.target;
    setIdentifier(
      isAdminLogin ? value : value.replace(/\D/g, "").slice(0, 8),
    );
    if (error) {
      setError("");
    }
  };

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!loginRole) {
      setError("Selecciona el tipo de cuenta.");
      return;
    }

    if (!isAdminLogin && !/^\d{1,8}$/.test(identifier.trim())) {
      setError("El número de cuenta debe contener solo números (máximo 8 dígitos).");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tipo: loginRole,
          ...(loginRole === "administrador"
            ? { no_empleado: identifier.trim() }
            : { numero_cuenta: identifier.trim() }),
          contraseña: password,
        }),
      });

      const contentType = response.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        throw new Error(
          "El backend respondió HTML en vez de JSON. Reinicia el backend para cargar /api/auth/login y vuelve a intentarlo.",
        );
      }

      const result = await response.json();
      const identity = result.data;
      const identityId =
        loginRole === "administrador"
          ? identity?.id_usuario
          : identity?.id_alumno;

      if (!response.ok || result.ok !== true || !identityId) {
        if (loginRole === "alumno" && result.motivo_rechazo) {
          throw new Error("Debes atenderte de forma presencial en CALE.");
        }
        throw new Error(
          result.error || "No se pudo iniciar sesión. Revisa tus credenciales.",
        );
      }

      if (loginRole === "administrador") {
        sessionStorage.removeItem("studentId");
        sessionStorage.removeItem("studentName");
        sessionStorage.removeItem("studentAccountNumber");
        sessionStorage.setItem("adminId", String(identity.id_usuario));
        sessionStorage.setItem(
          "adminName",
          `${identity.nombre} ${identity.apellido}`.trim(),
        );
        sessionStorage.setItem("adminRole", identity.rol || "admin");
        sessionStorage.setItem(
          "adminEmployeeNumber",
          identity.no_empleado || identifier.trim(),
        );
        navigate("/logged/admin");
      } else {
        sessionStorage.removeItem("adminId");
        sessionStorage.removeItem("adminName");
        sessionStorage.removeItem("adminRole");
        sessionStorage.removeItem("adminEmployeeNumber");
        sessionStorage.setItem("studentId", String(identity.id_alumno));
        sessionStorage.setItem(
          "studentName",
          `${identity.nombre} ${identity.apellido}`.trim(),
        );
        sessionStorage.setItem(
          "studentAccountNumber",
          identity.numero_cuenta || identifier.trim(),
        );
        navigate("/logged/alumnos");
      }
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "No se pudo conectar con el servidor.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="grid-container">
      <HeaderLoginCale className="header">
        <h1>{strings.titleApplication}</h1>
        <RhomboidWithUasLogos>
          <RhomboidContent>
            <UasLogos src={logouas} alt="" />
            <UasLogos src={logocvf} alt="" />
            <UasLogos src={logocei} alt="" />
            <UasLogos src={logocale} alt="" />
          </RhomboidContent>
        </RhomboidWithUasLogos>
      </HeaderLoginCale>

      <div className="main">
        <CardView className="cardlogin">
          <img src={logocale} alt="logo cale" className="logocale-login" />
          <h4 className="h4-cale">{strings.nameCALE}</h4>
          <form className="login-form" onSubmit={handleSubmit}>
            <div className="contenedor-toggle-buttons">
              <span className="tag-alumno">{strings.loginRoleStudent}</span>
              <ToggleButtonContainer>
                <InputToggleButton
                  type="radio"
                  name="loginRole"
                  id="alumnos"
                  value="alumno"
                  checked={loginRole === "alumno"}
                  onChange={handleRoleChange}
                />
                <LabelToggleButton htmlFor="alumnos"></LabelToggleButton>
              </ToggleButtonContainer>

              <span className="tag-administracion">
                {strings.loginRoleAdministrator}
              </span>
              <ToggleButtonContainer>
                <InputToggleButton
                  type="radio"
                  name="loginRole"
                  id="administrador"
                  value="administrador"
                  checked={loginRole === "administrador"}
                  onChange={handleRoleChange}
                />
                <LabelToggleButton htmlFor="administrador"></LabelToggleButton>
              </ToggleButtonContainer>
            </div>
            <InputFormCale
              placeholder={
                isAdminLogin
                  ? "No. de empleado"
                  : strings.placeHolderStudentAccountNumber
              }
              className="input"
              value={identifier}
              onChange={handleIdentifierChange}
              inputMode={isAdminLogin ? "text" : "numeric"}
              maxLength={isAdminLogin ? undefined : 8}
              autoComplete="username"
              required
            />
            <InputFormCale
              type="password"
              placeholder={strings.placeHolderStudentPassword}
              className="input"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              required
            />
            {error && (
              <p className="login-error" role="alert">
                {error}
              </p>
            )}
            <ButtonCale
              type="submit"
              className="buttoncale"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Iniciando sesión..." : strings.loginButtonText}
            </ButtonCale>
          </form>
          <Link to="/registro" className="iralformularioderegistro">
            <h5>{strings.registerGoToLink}</h5>
          </Link>
        </CardView>
      </div>
    </div>
  );
}

export default LogIn;
