import Combobox from "../../components/Combobox";
import "../../assets/css/input-popup.css";
import "../../assets/css/form-save-text.css";
import { useFormSaveText } from "./controller/formSaveTextCoontroller";
import { ImageUploadWebp } from "../../components/ImageUploadWebp";

export default function FormSaveText({ onCancel, onSave }) {
  
  const {
    dialogRef,
    id,
    name,
    setName,
    category,
    setCategory,
    categories,
    categoryState,
    categoryError,
    setCategoryError,
    fileError,
    setAttempt,
    setThumbnail,
    handleSubmit
  } = useFormSaveText({ onSave });
  

  return (
    <dialog
      ref={dialogRef}
      className="input-popup save-text-dialog"
      aria-labelledby={`${id}-title`}
      onCancel={(event) => { event.preventDefault(); onCancel(); }}
    >
      <form className="input-popup__form save-text-form" onSubmit={handleSubmit}>
        <h2 className="input-popup__title" id={`${id}-title`}>Save text</h2>
        <label className="input-popup__label" htmlFor={`${id}-thumbnail`}>Thumbnail</label>
        <ImageUploadWebp
            id={`${id}-thumbnail`}   
            onSuccess={(file, uploadDetails) => setThumbnail(uploadDetails.publicUrl)}
            onFailed={(error) => console.error("Upload failed:", error)}
            isMultipleSelect={false}
        />
        {fileError && <p className="save-text-error" id={`${id}-file-error`} role="alert">{fileError}</p>}

        <label className="input-popup__label" htmlFor={`${id}-name`}>Name</label>
        <input
          id={`${id}-name`}
          className="input input-popup__input"
          name="name"
          value={name}
          onChange={(event) => {
            event.target.setCustomValidity("");
            setName(event.target.value);
          }}
          placeholder="Enter a name"
          required
        />

        <label className="input-popup__label" htmlFor={`${id}-category`}>Category</label>
        <Combobox
          id={`${id}-category`}
          options={categories}
          labelKey="category"
          valueKey="category"
          value={category}
          onChange={(value) => { setCategory(value); setCategoryError(""); }}
          placeholder="Search categories..."
          disabled={categoryState !== "ready"}
          aria-required="true"
          aria-invalid={categoryError ? true : undefined}
          aria-describedby={categoryError ? `${id}-category-error` : undefined}
        />
        {categoryState === "loading" && <p className="save-text-hint" role="status">Loading categories...</p>}
        {categoryState === "ready" && categories.length === 0 && (
          <p className="save-text-hint" role="status">No categories available.</p>
        )}
        {categoryState === "error" && (
          <p className="save-text-error" role="alert">
            Unable to load categories.{" "}
            <button type="button" className="save-text-retry" onClick={() => setAttempt((value) => value + 1)}>
              Retry
            </button>
          </p>
        )}
        {categoryError && <p className="save-text-error" id={`${id}-category-error`} role="alert">{categoryError}</p>}

        <div className="input-popup__actions">
          <button type="button" className="outline-btn input-popup__button" onClick={onCancel}>Cancel</button>
          <button
            type="submit"
            className="input-popup__button input-popup__confirm"
            disabled={categoryState !== "ready" || categories.length === 0}
          >
            Save
          </button>
        </div>
      </form>
    </dialog>
  );
}