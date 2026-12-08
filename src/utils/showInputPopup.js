import "../assets/css/input-popup.css";

let nextPopupId = 0;

/**
 * Opens a text input dialog.
 * @param {object} [options]
 * @param {string} [options.title] Dialog title.
 * @param {string} [options.label] Input label.
 * @param {string} [options.placeholder] Input placeholder.
 * @param {string} [options.defaultValue] Initial input value.
 * @param {string} [options.confirmText] Confirmation button text.
 * @param {string} [options.cancelText] Cancel button text.
 * @param {boolean} [options.required] Whether an input value is required.
 * @returns {Promise<string|null>} Input value on confirmation, or null on cancellation.
 */
export function showInputPopup({
  title = "Enter a value",
  label = "Value",
  placeholder = "",
  defaultValue = "",
  confirmText = "Confirm",
  cancelText = "Cancel",
  required = false,
} = {}) {
  return new Promise((resolve, reject) => {
    const id = ++nextPopupId;
    const dialog = document.createElement("dialog");
    dialog.className = "input-popup";
    dialog.setAttribute("aria-labelledby", `input-popup-title-${id}`);

    const form = document.createElement("form");
    form.className = "input-popup__form";

    const heading = document.createElement("h2");
    heading.id = `input-popup-title-${id}`;
    heading.className = "input-popup__title";
    heading.textContent = title;

    const inputLabel = document.createElement("label");
    inputLabel.className = "input-popup__label";
    inputLabel.htmlFor = `input-popup-input-${id}`;
    inputLabel.textContent = label;

    const input = document.createElement("input");
    input.id = inputLabel.htmlFor;
    input.className = "input input-popup__input";
    input.type = "text";
    input.value = defaultValue;
    input.placeholder = placeholder;
    input.required = required;
    input.autofocus = true;

    const actions = document.createElement("div");
    actions.className = "input-popup__actions";
    const cancelButton = document.createElement("button");
    cancelButton.type = "button";
    cancelButton.className = "outline-btn input-popup__button";
    cancelButton.textContent = cancelText;
    const confirmButton = document.createElement("button");
    confirmButton.type = "submit";
    confirmButton.className = "input-popup__button input-popup__confirm";
    confirmButton.textContent = confirmText;
    actions.append(cancelButton, confirmButton);
    form.append(heading, inputLabel, input, actions);
    dialog.append(form);

    let result = null;
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      result = input.value;
      dialog.close();
    });
    dialog.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        dialog.close();
      }
    });
    cancelButton.addEventListener("click", () => dialog.close());
    dialog.addEventListener("close", () => {
      dialog.remove();
      resolve(result);
    }, { once: true });

    document.body.append(dialog);
    try {
      dialog.showModal();
      input.focus();
      input.select();
    } catch (error) {
      dialog.remove();
      reject(error);
    }
  });
}
