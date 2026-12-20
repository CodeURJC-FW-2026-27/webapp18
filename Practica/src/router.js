import express from "express";
import multer from "multer";
import * as Games from "./adminconsole.js";
import * as Consoles from "./database.js";
import { unlink } from "node:fs/promises";
import { readFile } from "node:fs/promises";
import Mustache from "mustache";

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png"];

function imageFilter(req, file, cb) {
  if (ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
    cb(null, true);
  } else {
    req.invalidImage = true;
    cb(null, false);
  }
}

const upload = multer({ dest: "uploads/", fileFilter: imageFilter });
const PAGE_SIZE = 6;

const CATEGORIES = [
  { label: "Sony", brand: "Sony" },
  { label: "Xbox", brand: "Xbox" },
  { label: "Nintendo", brand: "Nintendo" },
  { label: "Otros", brand: "Otros" },
];

const router = express.Router();
export default router;

// Middleware to build categories for all routes (header).
router.use((req, res, next) => {
  res.locals.categories = buildCategories("");
  next();
});

function readText(value) {
  return typeof value === "string" ? value.trim() : "";
}

function consoleFromBody(body) {
  return {
    name: readText(body.name),
    brand: readText(body.brand),
    year: parseInt(body.year),
    price: parseFloat(body.price),
    rate: parseFloat(body.rate),
    description: readText(body.description),
  };
}

const VALID_PEGI = [3, 7, 12, 16, 18];

function gameFromBody(body, file) {
  return {
    name: readText(body.name),
    price: parseFloat(body.price),
    ReleaseDate: new Date(body.date),
    pegi: parseInt(body.pegi),
    developer: readText(body.developer),
    genre: readText(body.genre),
    image: file ? "/uploads/" + file.filename : "",
    description: readText(body.description),
  };
}

function validateGame(game) {
  const errors = {};

  if (!game.name) {
    errors.name = "El nombre es obligatorio.";
  } else if (!/^[\p{Lu}\d]/u.test(game.name)) {
    errors.name = "Debe empezar por una mayúscula o número.";
  }

  if (!Number.isFinite(game.price) || game.price < 0) {
    errors.price = "Introduce un precio válido, mayor o igual que 0.";
  }

  const minDate = new Date("1972-09-15T00:00:00Z");
  if (
    Number.isNaN(game.ReleaseDate.getTime()) ||
    game.ReleaseDate < minDate
  ) {
    errors.date = "Introduce una fecha válida a partir del 15/09/1972.";
  }

  if (!VALID_PEGI.includes(game.pegi)) {
    errors.pegi = "Selecciona un PEGI válido.";
  }

  if (!game.developer) {
    errors.developer = "El desarrollador es obligatorio.";
  }

  if (!game.genre) {
    errors.genre = "El género es obligatorio.";
  }

  if (game.description.length < 10 || game.description.length > 800) {
    errors.description = "La descripción debe tener entre 10 y 800 caracteres.";
  }

  return errors;
}

async function validateGameWithName(consoleId, game, gameId) {
  const errors = validateGame(game);

  if (!errors.name) {
    const available = await Games.isGameNameAvailable(consoleId, game.name, gameId);
    if (!available) {
      errors.name = "Ya existe un videojuego con ese nombre en esta consola.";
    }
  }

  return errors;
}


function gameForClient(game, id) {
  return {
    _id: String(id),
    name: game.name,
    price: game.price,
    date: game.ReleaseDate.toISOString().slice(0, 10),
    pegi: game.pegi,
    developer: game.developer,
    genre: game.genre,
    image: game.image,
    description: game.description,
  };
}


async function removeUploadedFiles(files = {}) {
  const uploadedFiles = Object.values(files).flat();
  await Promise.all(
    uploadedFiles.map((file) => unlink(file.path).catch(() => {})),
  );
}

function buildHomeUrl(page, search, category) {
  const params = new URLSearchParams();
  if (search) {
    params.set("search", search);
  }
  if (category) {
    params.set("category", category);
  }
  if (page > 1) {
    params.set("page", page);
  }
  const query = params.toString();
  return query ? "/?" + query : "/";
}

function buildCategories(activeCategory) {
  return CATEGORIES.map((category) => ({
    label: category.label,
    url: buildHomeUrl(1, "", category.brand),
    active: category.brand === activeCategory,
  }));
}

router.get("/", async (req, res) => {
  const search = readText(req.query.search);
  const category = readText(req.query.category);

  const totalConsoles = await Consoles.countConsoles(search, category);
  const totalPages = Math.max(1, Math.ceil(totalConsoles / PAGE_SIZE));
  const page = Math.min(Math.max(parseInt(req.query.page) || 1, 1), totalPages);

  res.render("HOME/HOME", {
    Consoles: await Consoles.getConsolesPage(page, PAGE_SIZE, search, category),
    hasResults: totalConsoles > 0,
    search: search,
    total: totalConsoles,
    categories: buildCategories(category),
    allActive: category === "",
    page: page,
    category: category,
  });
});

router.get("/more", async (req, res) => {
  const from = Number(req.query.from) || 0; 
  const search = readText(req.query.search);
  const category = readText(req.query.category);

  const page = Math.floor(from / PAGE_SIZE) + 1;

  const total = await Consoles.countConsoles(search, category);

  const consoles = await Consoles.getConsolesPage(
    page,
    PAGE_SIZE,
    search,
    category,
  );

  const template = await readFile(
    new URL("../views/partials/console-cards.html", import.meta.url),
    "utf8",
  );

  const html = Mustache.render(template, {
    Consoles: consoles,
  });

  res.set("X-Has-More", from + PAGE_SIZE < total ? "true" : "false"); 
  res.type("html").send(html);
});

router.get("/console/new", (req, res) => {
  res.render("consoleForm/consoleForm", {
    action: "/console/new",
    submitText: "Añadir consola",
    cancelUrl: "/",
    isNew: true,
  });
});

router.get("/console/:id/edit", async (req, res) => {
  const console = await Consoles.getConsole(req.params.id);
  if (!console) {
    res.redirect("/");
    return;
  }

  res.render("consoleForm/consoleForm", {
    console: console,
    action: `/console/${console._id}/edit`,
    submitText: "Guardar cambios",
    cancelUrl: `/getconsole/${console._id}`,
    isSony: console.brand === "Sony",
    isXbox: console.brand === "Xbox",
    isNintendo: console.brand === "Nintendo",
    isOtros: console.brand === "Otros",
  });
});

router.post(
  "/console/:id/edit",
  upload.fields([
    { name: "imagepreview", maxCount: 1 },
    { name: "imagemain", maxCount: 1 },
  ]),
  async (req, res) => {
    const name = readText(req.body.name);
    const description = readText(req.body.description);
    const validName = await Consoles.validName(name, req.params.id);
    const firstMayus = /^\p{Lu}/u.test(name);
    const validDescription =
      description.length > 10 && description.length < 800;
    const imagePreview =
        req.files && req.files.imagepreview && req.files.imagepreview[0];
    const imageMain =
        req.files && req.files.imagemain && req.files.imagemain[0];
    const previewRemovedWithoutNew = req.body.deleteImagePreview === "true" && !imagePreview;
    const mainRemovedWithoutNew = req.body.deleteImageMain === "true" && !imageMain;

    if (validName && validDescription && firstMayus && !req.invalidImage && !previewRemovedWithoutNew && !mainRemovedWithoutNew) {
      const data = consoleFromBody(req.body);

      if (imagePreview) {
        data.imagepreview = "/uploads/" + imagePreview.filename;
      }
      if (imageMain) {
        data.imagemain = "/uploads/" + imageMain.filename;
      }

      await Consoles.updateConsole(req.params.id, data);

      res.json({
        valid: true,
        message: "Consola actualizada correctamente",
        url: "/getconsole/" + req.params.id,
      });
    } else {
      let message = "";
      if (!validName) {
        message = message + "El nombre de la consola ya existe.\n";
      }
      if (!firstMayus) {
        message =
          message +
          "Nombre es inválido. El primer caracter debe ser mayúscula o número.\n";
      }
      if (!validDescription) {
        message =
          message +
          "Descripción inválida. Debe tener entre 10 y 800 caracteres.\n";
      }
      if (req.invalidImage) {
        message = message + "La imagen debe ser JPG, JPEG o PNG.\n";
      }
      if (previewRemovedWithoutNew) {
        message = message + "Has quitado la imagen de la consola. Debes seleccionar otra.\n";
      }
      if (mainRemovedWithoutNew) {
        message = message + "Has quitado la imagen de fondo. Debes seleccionar otra.\n";
      }

      await removeUploadedFiles(req.files);
      res.json({
        valid: false,
        message: message,
      });
    }
  },
);

router.post(
  "/console/new",
  upload.fields([
    { name: "imagepreview", maxCount: 1 },
    { name: "imagemain", maxCount: 1 },
  ]),
  async (req, res) => {
    const name = readText(req.body.name);
    const description = readText(req.body.description);
    const validName = await Consoles.validName(name);
    const firstMayus = /^\p{Lu}/u.test(name);
    const validDescription =
      description.length > 10 && description.length < 800;

    if (validName && validDescription && firstMayus && !req.invalidImage) {
      const console = consoleFromBody(req.body);
      const imagePreview =
        req.files && req.files.imagepreview && req.files.imagepreview[0];
      const imageMain =
        req.files && req.files.imagemain && req.files.imagemain[0];
      if (imagePreview) {
        console.imagepreview = "/uploads/" + imagePreview.filename;
      }
      if (imageMain) {
        console.imagemain = "/uploads/" + imageMain.filename;
      }

      const id = await Consoles.addConsole(console);

      res.json({
        valid: true,
        message: "Consola añadida correctamente",
        url: "/getconsole/" + id,
      });
    } else {
      let message = "";
      if (!validName) {
        message = message + "El nombre de la consola ya existe.\n";
      }
      if (!firstMayus) {
        message =
          message +
          "Nombre es inválido. El primer caracter debe ser mayúscula o número.\n";
      }
      if (!validDescription) {
        message =
          message +
          "Descripción inválida. Debe tener entre 10 y 800 caracteres.\n";
      }
      if (req.invalidImage) {
        message = message + "La imagen debe ser JPG, JPEG o PNG.\n";
      }

      await removeUploadedFiles(req.files);
      res.json({
        valid: false,
        message: message,
      });
    }
  },
);

router.get("/getconsole/:id", async (req, res) => {
  res.render("consolePage/consolePage", {
    console: await Consoles.getConsole(req.params.id),
    games: await Games.getGames(req.params.id),
    action: `/console/${req.params.id}/game/new`,
    cancelUrl: `/getconsole/${req.params.id}`,
    submitText: "Añadir videojuego",
    pegiOptions: VALID_PEGI.map((p) => ({
      value: p,
      selected: false,
    })),
  });
});


router.post(
  "/console/:id/game/new",
  upload.single("image"),
  async (req, res) => {
    const game = gameFromBody(req.body, req.file);
    const errors = await validateGameWithName(req.params.id, game);

    if (req.invalidImage) {
      errors.image = "La imagen debe ser JPG, JPEG o PNG.";
    } else if (!game.image) {
      errors.image = "La imagen es obligatoria.";
    }

    if (Object.keys(errors).length > 0) {
      if (req.file) {
        await unlink(req.file.path).catch(() => {});
      }

      return res.status(400).json({
        valid: false,
        errors,
      });
    }

    const id = await Games.addGame(req.params.id, game);

    res.status(201).json({
      valid: true,
      message: "Videojuego añadido correctamente.",
      game: gameForClient(game, id),
    });
  },
);

router.get("/console/:id/game/:gameId/data", async (req, res) => {
  const game = await Games.getGame(req.params.gameId);
  if (!game) {
    return res.status(404).json({ error: "Juego no encontrado" });
  }

  res.json({
    name: game.name,
    price: game.price,
    date: game.ReleaseDate.toISOString().slice(0, 10),
    pegi: game.pegi,
    developer: game.developer,
    genre: game.genre,
    description: game.description,
  });
});


router.post(
  "/console/:id/game/:gameId/edit",
  upload.single("image"),
  async (req, res) => {
    const oldGame = await Games.getGame(req.params.gameId);

    if (!oldGame) {
      if (req.file) {
        await unlink(req.file.path).catch(() => {});
      }

      return res.status(404).json({
        valid: false,
        message: "No se encontró el videojuego.",
      });
    }

    const game = gameFromBody(req.body, req.file);
    const errors = await validateGameWithName(req.params.id, game, req.params.gameId);

    if (req.invalidImage) {
      errors.image = "La imagen debe ser JPG, JPEG o PNG.";
    }

    if (Object.keys(errors).length > 0) {
      if (req.file) {
        await unlink(req.file.path).catch(() => {});
      }

      return res.status(400).json({
        valid: false,
        errors,
      });
    }

    if (!game.image) {
      game.image = oldGame.image;
    }

    await Games.updateGame(req.params.gameId, game);

    res.json({
      valid: true,
      message: "Videojuego actualizado correctamente.",
      game: gameForClient(game, oldGame._id),
    });
  },
);

router.delete("/console/:id/game/:gameId", async (req, res) => {
  await Games.deleteGame(req.params.gameId);

  res.json({ deletedId: req.params.gameId });
});

router.get("/console/check-name", async (req, res) => {
  const name = readText(req.query.name);
  const id = req.query.id || undefined;

  const available = await Consoles.validName(name, id);
  res.json({ available });
});

router.delete("/console/:id", async (req, res) => {
  try {
    await Consoles.deleteConsole(req.params.id);
    await Games.deleteAllGames(req.params.id);
    res.json({ valid: true, url: "/" });
  } catch (error) {
    res.status(500).json({ valid: false, message: "No se ha podido eliminar la consola." });
  }
});
router.get("/console/:id/game/check-name", async (req, res) => {
  const name = readText(req.query.name);
  const gameId = req.query.gameId || undefined;

  const available = await Games.isGameNameAvailable(req.params.id, name, gameId);
  res.json({ available });
});
