import { useState, useSyncExternalStore } from "react";
import { AlertCircle, AlertTriangle, Info, X } from "lucide-react";
import { dismissMessage, getMessages, subscribeToMessages } from "../utils/showMessage";
import "../assets/css/message-center.css";

const ICONS = { warning: AlertTriangle, info: Info, error: AlertCircle };

function Message({ message }) {
  const Icon = ICONS[message.type];
  const [animationDelay] = useState(() => Math.min(0, message.createdAt - Date.now()));

  return (
    <div className={`message-center__message message-center__message--${message.type}`}
      role={message.type === "info" ? "status" : "alert"}>
      {message.duration > 0 && (
        <div className="message-center__progress" aria-hidden="true"
          style={{ animationDuration: `${message.duration}ms`, animationDelay: `${animationDelay}ms` }} />
      )}
      <Icon className="message-center__icon" size={20} aria-hidden="true" />
      <span className="message-center__text">{message.text}</span>
      <button className="message-center__close" type="button"
        aria-label="Dismiss message" onClick={() => dismissMessage(message.id)}>
        <X size={18} aria-hidden="true" />
      </button>
    </div>
  );
}

export default function MessageCenter() {
  const messages = useSyncExternalStore(subscribeToMessages, getMessages, getMessages);

  return (
    <div className="message-center" aria-label="Notifications">
      {messages.map((message) => <Message key={message.id} message={message} />)}
    </div>
  );
}
