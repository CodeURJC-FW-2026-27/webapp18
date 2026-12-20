document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("game-form");
  if (!form) return;

  const title = document.getElementById("form-title");
  const submitBtn = document.getElementById("form-submit");
  const cancelBtn = document.getElementById("form-cancel");
  const imageInput = document.getElementById("image");
  const gamesList = document.getElementById("games-list");

  const consoleId = form.dataset.consoleId;
  const addAction = form.dataset.addAction;

  const nameInput = document.getElementById("name");
  const priceInput = document.getElementById("price");
  const dateInput = document.getElementById("date");
  const pegiInput = document.getElementById("pegi");
  const developerInput = document.getElementById("developer");
  const genreInput = document.getElementById("genre");
  const descriptionInput = document.getElementById("description");

  function setFieldError(input, message) {
    input.classList.toggle("is-invalid", message !== "");
    document.getElementById(`error-${input.id}`).textContent = message;
  }

  function validateName() {
    const name = nameInput.value.trim();
    let message = "";

    if (!name) {
      message = "El nombre es obligatorio.";
    } else if (!/^[\p{Lu}\d]/u.test(name)) {
      message = "El nombre debe empezar por una mayúscula o un número.";
    }

    setFieldError(nameInput, message);
    return message === "";
  }

  function validatePrice() {
    const price = Number(priceInput.value);
    let message = "";

    if (priceInput.value === "" || !Number.isFinite(price) || price < 0) {
      message = "Introduce un precio válido, mayor o igual que 0.";
    }

    setFieldError(priceInput, message);
    return message === "";
  }

  function validateDate() {
    let message = "";
    const value = dateInput.value;

    if (!value || value < "1972-09-15") {
      message = "Introduce una fecha válida a partir del 15/09/1972.";
    }

    setFieldError(dateInput, message);
    return message === "";
  }

  function validatePegi() {
    const allowed = ["3", "7", "12", "16", "18"];
    const message = allowed.includes(pegiInput.value)
      ? ""
      : "Selecciona un PEGI válido.";

    setFieldError(pegiInput, message);
    return message === "";
  }

  function validateDeveloper() {
    const message = developerInput.value.trim()
      ? ""
      : "El desarrollador es obligatorio.";

    setFieldError(developerInput, message);
    return message === "";
  }

  function validateGenre() {
    const message = genreInput.value.trim()
      ? ""
      : "El género es obligatorio.";

    setFieldError(genreInput, message);
    return message === "";
  }

  function validateImage() {
    const image = imageInput.files[0];
    const isAdding = form.getAttribute("action") === addAction;
    let message = "";

    if (isAdding && !image) {
      message = "La imagen es obligatoria.";
    } else if (
      image &&
      !["image/jpeg", "image/png"].includes(image.type)
    ) {
      message = "La imagen debe ser JPG, JPEG o PNG.";
    }

    setFieldError(imageInput, message);
    return message === "";
  }

  function validateDescription() {
    const length = descriptionInput.value.trim().length;
    let message = "";

    if (length < 10 || length > 800) {
      message = "La descripción debe tener entre 10 y 800 caracteres.";
    }

    setFieldError(descriptionInput, message);
    return message === "";
  }

  function validateForm() {
    const results = [
      validateName(),
      validatePrice(),
      validateDate(),
      validatePegi(),
      validateDeveloper(),
      validateGenre(),
      validateImage(),
      validateDescription(),
    ];

    return results.every(Boolean);
  }

  function clearFormErrors() {
    [
      nameInput,
      priceInput,
      dateInput,
      pegiInput,
      developerInput,
      genreInput,
      imageInput,
      descriptionInput,
    ].forEach((input) => setFieldError(input, ""));
  }

  function showErrorModal(message) {
  document.getElementById("game-error-modal-body").textContent = message;
  bootstrap.Modal
    .getOrCreateInstance(document.getElementById("game-error-modal"))
    .show();
}

function showServerErrors(errors, message) {
  clearFormErrors();
  const messages = [];

  if (errors) {
    for (const [field, fieldMessage] of Object.entries(errors)) {
      const input = document.getElementById(field);

      if (input) {
        setFieldError(input, fieldMessage);
        messages.push(fieldMessage);
      }
    }
  }

  showErrorModal(
    messages.length > 0
      ? messages.join("\n")
      : message || "No se pudo guardar el videojuego."
  );
}

function setAddMode() {
  form.reset();
  form.setAttribute("action", addAction);
  title.textContent = "Añadir videojuego";
  submitBtn.textContent = "Añadir videojuego";
  imageInput.required = true;
  clearFormErrors();
}

  async function loadGame(gameId) {
    try {
      const response = await fetch(
        `/console/${consoleId}/game/${gameId}/data`
      );

      if (!response.ok) {
        alert("No se pudieron mostrar los datos del juego.");
        return;
      }

      const game = await response.json();

      nameInput.value = game.name;
      priceInput.value = game.price;
      dateInput.value = game.date;
      pegiInput.value = game.pegi;
      developerInput.value = game.developer;
      genreInput.value = game.genre;
      descriptionInput.value = game.description;

      form.setAttribute(
        "action",
        `/console/${consoleId}/game/${gameId}/edit`
      );
      title.textContent = "Editar videojuego";
      submitBtn.textContent = "Guardar cambios";
      imageInput.required = false;
      clearFormErrors();

      form.scrollIntoView({ behavior: "smooth" });
    } catch (error) {
      console.error("Error al cargar el videojuego:", error);
      alert("No se pudieron mostrar los datos del juego.");
    }
  }

  function addCardLine(parent, label, value) {
    const paragraph = document.createElement("p");
    const strong = document.createElement("span");

    strong.className = "fw-bold";
    strong.textContent = label;
    paragraph.append(strong, document.createTextNode(` ${value}`));
    parent.append(paragraph);
  }

  function createGameCard(game) {
    const column = document.createElement("div");
    column.className = "col mb-5";
    column.id = `game-${game._id}`;

    const card = document.createElement("div");
    card.className = "card h-100";

    const image = document.createElement("img");
    image.className = "card-img-top";
    image.src = game.image;
    image.alt = game.name;
    card.append(image);

    const body = document.createElement("div");
    body.className = "card-body p-4";

    const nameWrapper = document.createElement("div");
    nameWrapper.className = "text-center";

    const name = document.createElement("h5");
    name.className = "fw-bolder";
    name.textContent = game.name;
    nameWrapper.append(name);
    body.append(nameWrapper);

    const details = document.createElement("div");
    details.className = "text-left";

    addCardLine(details, "Precio:", `${game.price} €`);
    addCardLine(details, "Fecha de salida:", game.date);
    addCardLine(details, "PEGI:", `PEGI ${game.pegi}`);
    addCardLine(details, "Desarrollador:", game.developer);
    addCardLine(details, "Género:", game.genre);
    addCardLine(details, "Descripción:", game.description);

    body.append(details);
    card.append(body);

    const footer = document.createElement("div");
    footer.className =
      "card-footer p-0 pb-4 pt-0 border-top-0 bg-transparent";

    const actions = document.createElement("div");
    actions.className = "text-center";

    const editButton = document.createElement("a");
    editButton.className = "btn btn-outline-dark mt-auto mx-2 edit-game-btn";
    editButton.href = `/console/${consoleId}/game/${game._id}/edit`;
    editButton.dataset.gameId = game._id;
    editButton.textContent = "Editar";

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className =
      "btn btn-outline-dark mt-auto mx-2 delete-game-btn";
    deleteButton.dataset.gameId = game._id;
    deleteButton.textContent = "Eliminar";

    actions.append(editButton, deleteButton);
    footer.append(actions);
    card.append(footer);
    column.append(card);

    return column;
  }

   [
    [priceInput, "input"],
    [dateInput, "input"],
    [pegiInput, "change"],
    [developerInput, "input"],
    [genreInput, "input"],
    [imageInput, "change"],
    [descriptionInput, "input"],
  ].forEach(([input, eventName]) => {
    input.addEventListener(eventName, () => setFieldError(input, ""));
  });

  nameInput.addEventListener("input", validateName);

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!validateForm()) {
      const messages = Array.from(
        form.querySelectorAll(".invalid-feedback")
      )
      .map((element) => element.textContent.trim())
      .filter((message) => message !== "");

      showErrorModal(
        messages.length > 0
        ? messages.join("\n")
        : "Revisa los datos del formulario."
      );
      return;
  }

    const isAdding = form.getAttribute("action") === addAction;
    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm"></span> Guardando...';

    try {
      const response = await fetch(form.action, {
        method: "POST",
        body: new FormData(form),
      });

      const result = await response.json();

      if (!response.ok || !result.valid) {
        showServerErrors(result.errors, result.message);
        return;
      }

      if (isAdding) {
        gamesList.append(createGameCard(result.game));
      } else {
        const oldCard = document.getElementById(`game-${result.game._id}`);

        if (oldCard) {
          oldCard.replaceWith(createGameCard(result.game));
        }
      }

      setAddMode();

      document.getElementById(`game-${result.game._id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });

    } catch (error) {
      console.error("Error al guardar el videojuego:", error);
      showErrorModal("No se pudo conectar con el servidor.");
    } finally {
  submitBtn.disabled = false;
  if (submitBtn.innerHTML.includes("spinner-border")) {
    submitBtn.textContent = originalText;
    }
   }
  });

  cancelBtn.addEventListener("click", (event) => {
    event.preventDefault();
    setAddMode();
  });
 
  let gameToDelete = null;

  const deleteModalElement = document.getElementById("delete-game-modal");
  const deleteModal = bootstrap.Modal.getOrCreateInstance(deleteModalElement);
  const confirmDeleteButton = document.getElementById("confirm-delete-game");

  gamesList.addEventListener("click", async (event) => {
    if (!(event.target instanceof Element)) return;

    const editButton = event.target.closest(".edit-game-btn");

    if (editButton) {
      event.preventDefault();
      await loadGame(editButton.dataset.gameId);
      return;
    }

    const deleteButton = event.target.closest(".delete-game-btn");
    if (!deleteButton) return;

    gameToDelete = deleteButton.dataset.gameId;
    deleteModal.show();
  });

  deleteModalElement.addEventListener("hidden.bs.modal", () => {
    gameToDelete = null;
  });

  confirmDeleteButton.addEventListener("click", async () => {
    if (!gameToDelete) return;

    const gameId = gameToDelete;
    confirmDeleteButton.disabled = true;

    try {
      const response = await fetch(
        `/console/${consoleId}/game/${gameId}`,
        { method: "DELETE" }
      );

      if (!response.ok) {
        deleteModal.hide();
        showErrorModal("No se pudo eliminar el videojuego.");
        return;
      }

      const result = await response.json();
      document.getElementById(`game-${result.deletedId}`)?.remove();

      deleteModal.hide();

    } catch (error) {
      console.error("Error al eliminar el videojuego:", error);
      deleteModal.hide();
      showErrorModal("No se pudo conectar con el servidor.");

    } finally {
      confirmDeleteButton.disabled = false;
    }
  });


});