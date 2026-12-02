import StringsCale from "../constants/strings.js";
import {
  ModalOverlayCale,
  ModalCardCale
} from "../styled_components/styled_components.js";

function ShowRejectionMessage({ onClose, rejectionMessage }) {
  const strings = StringsCale();

  return (
    <ModalOverlayCale onClick={onClose}>
      <ModalCardCale onClick={(e) => e.stopPropagation()}>
        <h2>{strings.rejectionTitle}</h2>
        <div className="rejection-message">
            <p>{rejectionMessage}</p>
        </div>
      </ModalCardCale>
    </ModalOverlayCale>
  );
}

export default ShowRejectionMessage;