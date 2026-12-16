document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("game-form");
  if (!form) return;

  const title = document.getElementById("form-title");
  const submitBtn = document.getElementById("form-submit");
  const cancelBtn = document.getElementById("form-cancel");
  const imageInput = document.getElementById("image");

  const consoleId = form.dataset.consoleId;
  const addAction = form.dataset.addAction;

  function setAddMode() {
    form.reset();
    form.setAttribute("action", addAction);
    title.textContent = "Añadir videojuego";
    submitBtn.textContent = "Añadir videojuego";
    imageInput.required = true;
  }

  async function loadGame(gameId) {
    const response = await fetch(`/console/${consoleId}/game/${gameId}/data`);
    if (!response.ok) {
      alert("No se pudieron mostrar los datos del juego.");
      return;
    }
    const game = await response.json();

    document.getElementById("name").value = game.name;
    document.getElementById("price").value = game.price;
    document.getElementById("date").value = game.date;
    document.getElementById("pegi").value = game.pegi;
    document.getElementById("developer").value = game.developer;
    document.getElementById("genre").value = game.genre;
    document.getElementById("description").value = game.description;

    form.setAttribute("action", `/console/${consoleId}/game/${gameId}/edit`);
    title.textContent = "Editar videojuego";
    submitBtn.textContent = "Guardar cambios";
    imageInput.required = false;

    form.scrollIntoView({ behavior: "smooth" });
  }
  document.querySelectorAll(".edit-game-btn").forEach((btn) => {
    btn.addEventListener("click", (event) => {
      event.preventDefault();
      loadGame(btn.dataset.gameId);
    });
  });

  cancelBtn.addEventListener("click", (event) => {
    event.preventDefault();
    setAddMode();
  });

  document.querySelectorAll(".delete-game-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (!confirm("¿Seguro que quieres eliminar este videojuego?")) return;

      const gameId = btn.dataset.gameId;
      const response = await fetch(`/console/${consoleId}/game/${gameId}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        alert("No se pudo eliminar el videojuego.");
        return;
      }

      const data = await response.json();
      document.getElementById(`game-${data.deletedId}`).remove();
    });
  });
});
