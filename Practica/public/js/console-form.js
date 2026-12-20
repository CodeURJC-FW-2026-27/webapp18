const form = document.getElementById("console-form");
const nameInput = document.getElementById("nombre");
const brandInput = document.getElementById("marca");
const yearInput = document.getElementById("anio");
const imagePreviewInput = document.getElementById("imagenpreview");
const imageMainInput = document.getElementById("imagenmain");
const imagePreviewImg = document.getElementById("preview-image");
const deleteImagePreviewInput = document.getElementById("deleteImagePreview");
const deleteImageMainInput = document.getElementById("deleteImageMain");
const imageMainImg = document.getElementById("main-image");
const priceInput = document.getElementById("precio");
const rateInput = document.getElementById("valoracion");
const descriptionInput = document.getElementById("descripcion");
const saveButton = document.getElementById("save-button");
const saveButtonHtml = saveButton.innerHTML;

const consoleId = form.dataset.id || "";

function showError(input, errorId, message) {
    input.classList.add("is-invalid");
    document.getElementById(errorId).textContent = message;
}

function clearError(input, errorId) {
    input.classList.remove("is-invalid");
    document.getElementById(errorId).textContent = "";
}

function validateBrand() {
    if (brandInput.value === "") {
        showError(brandInput, "error-brand", "Selecciona una marca.");
        return false;
    }
    clearError(brandInput, "error-brand");
    return true;
}

function validateYear() {
    const year = Number(yearInput.value);
    if (yearInput.value === "" || !Number.isInteger(year)) {
        showError(yearInput, "error-year", "El año es obligatorio y debe ser un número entero.");
        return false;
    }
    if (year < 1972 || year > 2026) {
        showError(yearInput, "error-year", "El año debe estar entre 1972 y 2026.");
        return false;
    }
    clearError(yearInput, "error-year");
    return true;
}

function validatePrice() {
    const price = Number(priceInput.value);
    if (priceInput.value === "") {
        showError(priceInput, "error-price", "El precio es obligatorio.");
        return false;
    }
    if (price < 0 || price > 1000000) {
        showError(priceInput, "error-price", "Introduce un precio válido, mayor o igual que 0.");
        return false;
    }
    clearError(priceInput, "error-price");
    return true;
}

function validateRate() {
    const rate = Number(rateInput.value);
    if (rateInput.value === "") {
        showError(rateInput, "error-rate", "La valoración es obligatoria.");
        return false;
    }
    if (rate < 0 || rate > 5) {
        showError(rateInput, "error-rate", "La valoración debe estar entre 0 y 5.");
        return false;
    }
    clearError(rateInput, "error-rate");
    return true;
}

function validateDescription() {
    const length = descriptionInput.value.trim().length;
    if (length <= 10 || length >= 800) {
        showError(descriptionInput, "error-description",
            "La descripción debe tener más de 10 y menos de 800 caracteres.");
        return false;
    }
    clearError(descriptionInput, "error-description");
    return true;
}
function validateImage(input, deleteInput, errorId) {
    const file = input.files[0];

    if (file === undefined && (input.required || deleteInput.value === "true")) {
        showError(input, errorId, "La imagen es obligatoria.");
        return false;
    }
    if (file !== undefined && file.type !== "image/jpeg" && file.type !== "image/png") {
        showError(input, errorId, "La imagen debe ser JPG, JPEG o PNG.");
        return false;
    }
    clearError(input, errorId);
    return true;
}

function previewImage(input, imgElement, deleteInput, removeBtn) {
    const file = input.files[0];
    if (file) {

        if (deleteInput) {
            deleteInput.value = "false";
        }

        const reader = new FileReader();
        reader.onload = function (e) {
            imgElement.src = e.target.result;
            imgElement.style.display = "block";
            if (removeBtn) removeBtn.style.display = "inline-block";
        };
        reader.readAsDataURL(file);
    } else {
        imgElement.style.display = "none";
        
        if (removeBtn) removeBtn.style.display = "none";
        if (deleteInput) deleteInput.value = "false";
    }}

function removeImage(input, imgElement, deleteInput, removeBtn) {
    input.value = "";
    imgElement.src = "";
    imgElement.style.display = "none";
    if (removeBtn) removeBtn.style.display = "none";

    if (deleteInput)
        deleteInput.value = "true";
    
}


function validateImagePreview() {
    return validateImage(imagePreviewInput, deleteImagePreviewInput, "error-imagepreview");
}

function validateImageMain() {
    return validateImage(imageMainInput, deleteImageMainInput, "error-imagemain");
}

async function validateName() {
    const name = nameInput.value.trim();

    if (name === "") {
        showError(nameInput, "error-name", "El nombre es obligatorio.");
        return false;
    }
    if (!/^\p{Lu}/u.test(name)) {
        showError(nameInput, "error-name", "El nombre debe empezar por una letra mayúscula.");
        return false;
    }

    const response = await fetch(
        `/console/check-name?name=${encodeURIComponent(name)}&id=${encodeURIComponent(consoleId)}`
    );
    const result = await response.json();

    if (!result.available) {
        showError(nameInput, "error-name", "El nombre de la consola ya existe.");
        return false;
    }

    clearError(nameInput, "error-name");
    return true;
}

function clearErrorOnEdit(input, errorId, eventName) {
    input.addEventListener(eventName, function () {
        clearError(input, errorId);
    });
}

function showErrorModal(message) {
    document.getElementById("error-modal-body").textContent = message;
    bootstrap.Modal.getOrCreateInstance(document.getElementById("error-modal")).show();
}

clearErrorOnEdit(brandInput, "error-brand", "change");
clearErrorOnEdit(yearInput, "error-year", "input");
clearErrorOnEdit(priceInput, "error-price", "input");
clearErrorOnEdit(rateInput, "error-rate", "input");
clearErrorOnEdit(descriptionInput, "error-description", "input");
clearErrorOnEdit(imagePreviewInput, "error-imagepreview", "change");
clearErrorOnEdit(imageMainInput, "error-imagemain", "change");
nameInput.addEventListener("input", validateName);

form.addEventListener("change", function (event) {
    if (event.target === imagePreviewInput) {
        previewImage(
        imagePreviewInput,
        imagePreviewImg,
        deleteImagePreviewInput,
        document.getElementById("remove-preview-image"));
    }
    if (event.target === imageMainInput) {
        previewImage(
            imageMainInput,
            imageMainImg,
            deleteImageMainInput,
            document.getElementById("remove-main-image"));
    }
});


function setupDropZone(zone, input, imgElement, deleteInput, removeBtn) {

    zone.addEventListener("dragover", function (event) {
        event.preventDefault();
        zone.classList.add("bg-secondary", "bg-opacity-25");
    });

    zone.addEventListener("dragleave", function () {
        zone.classList.remove("bg-secondary", "bg-opacity-25");
    });

    zone.addEventListener("drop", function (event) {
        event.preventDefault();
        zone.classList.remove("bg-secondary", "bg-opacity-25");

        input.files = event.dataTransfer.files;

        previewImage(input, imgElement, deleteInput, removeBtn);
    });
}

setupDropZone(
    document.getElementById("drop-preview"),
    imagePreviewInput,
    imagePreviewImg,
    deleteImagePreviewInput,
    document.getElementById("remove-preview-image")
);

setupDropZone(
    document.getElementById("drop-main"),
    imageMainInput,
    imageMainImg,
    deleteImageMainInput,
    document.getElementById("remove-main-image")
);

window.addEventListener("dragover", function (event) {
    event.preventDefault();
});

window.addEventListener("drop", function (event) {
    event.preventDefault();
});



form.addEventListener("submit", async function (event) {
    event.preventDefault();

   const nameOk = await validateName();
    const brandOk = validateBrand();
    const yearOk = validateYear();
    const previewOk = validateImagePreview();
    const mainOk = validateImageMain();
    const priceOk = validatePrice();
    const rateOk = validateRate();
    const descriptionOk = validateDescription();

    if (nameOk && brandOk && yearOk && previewOk && mainOk && priceOk && rateOk && descriptionOk) {
        saveButton.disabled = true;
        saveButton.innerHTML = '<span class="spinner-border spinner-border-sm"></span> Guardando...';

        let result;

        try {
            const response = await fetch(form.action, {
                method: "POST",
                body: new FormData(form),
            });
            result = await response.json();
        } catch (error) {
            result = { valid: false, message: "No se ha podido conectar con el servidor." };
        }

        saveButton.disabled = false;
        saveButton.innerHTML = saveButtonHtml;

        if (result && result.valid) {
            window.location = result.url;
        } else {
            const errorMessage = result && result.message ? result.message : "Ha ocurrido un error al procesar los datos.";
            showErrorModal(errorMessage);
        }
    } else {
        const errorMessages = Array.from(
            document.querySelectorAll(".invalid-feedback")
        )
            .map((feedback) => feedback.textContent.trim())
            .filter((message) => message !== "");

        showErrorModal(
            errorMessages.length > 0
                ? errorMessages.join("\n")
                : "Revisa los datos antes de guardar la consola."
        );
    }
});