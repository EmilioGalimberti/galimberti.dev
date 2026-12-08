#!/usr/bin/env node

import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const fileUrl = new URL("../features_list.json", import.meta.url);
const filePath = fileURLToPath(fileUrl);
const rootDir = path.dirname(filePath);
const errors = [];

let backlog;

try {
  backlog = JSON.parse(readFileSync(filePath, "utf8"));
} catch (error) {
  console.error(`features_list.json no contiene JSON válido: ${error.message}`);
  process.exit(1);
}

const fail = (message) => errors.push(message);
const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const isNonEmptyString = (value) => typeof value === "string" && value.trim().length > 0;
const isDate = (value) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
const expectedStatuses = ["pending", "in_progress", "blocked", "review", "done"];

if (!isObject(backlog)) {
  fail("La raíz debe ser un objeto.");
} else {
  if (backlog.schemaVersion !== 1) fail("schemaVersion debe ser 1.");
  if (backlog.project !== "galimberti.dev") fail("project debe ser galimberti.dev.");
  if (!isDate(backlog.updatedAt)) fail("updatedAt debe tener formato YYYY-MM-DD.");

  if (!isObject(backlog.policy)) {
    fail("policy debe ser un objeto.");
  } else {
    const { policy } = backlog;
    if (policy.userSelectsFeature !== true) fail("policy.userSelectsFeature debe ser true.");
    if (policy.oneFeatureAtATime !== true) fail("policy.oneFeatureAtATime debe ser true.");
    if (policy.autoSelectNextFeature !== false) fail("policy.autoSelectNextFeature debe ser false.");
    if (policy.doneRequiresExplicitUserApproval !== true) {
      fail("policy.doneRequiresExplicitUserApproval debe ser true.");
    }
    if (JSON.stringify(policy.validStatuses) !== JSON.stringify(expectedStatuses)) {
      fail(`policy.validStatuses debe ser ${expectedStatuses.join(", ")}.`);
    }
    if (policy.userOnlyStatus !== "done") fail("policy.userOnlyStatus debe ser done.");
  }

  if (!Array.isArray(backlog.features) || backlog.features.length === 0) {
    fail("features debe ser un array no vacío.");
  }
}

if (errors.length > 0) {
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

const features = backlog.features;
const byId = new Map();
const activeStatuses = new Set(["in_progress", "blocked", "review"]);

features.forEach((feature, index) => {
  const label = isObject(feature) && isNonEmptyString(feature.id) ? feature.id : `features[${index}]`;

  if (!isObject(feature)) {
    fail(`${label}: cada feature debe ser un objeto.`);
    return;
  }

  if (!/^F\d{3,}$/.test(feature.id ?? "")) fail(`${label}: id debe tener formato F001, F002, etc.`);
  if (byId.has(feature.id)) fail(`${label}: id duplicado.`);
  byId.set(feature.id, feature);

  if (!isNonEmptyString(feature.title)) fail(`${label}: title es obligatorio.`);
  if (!isNonEmptyString(feature.description)) fail(`${label}: description es obligatorio.`);
  if (!isNonEmptyString(feature.phase)) fail(`${label}: phase es obligatorio.`);
  if (typeof feature.mvp !== "boolean") fail(`${label}: mvp debe ser boolean.`);
  if (!expectedStatuses.includes(feature.status)) fail(`${label}: status inválido (${feature.status}).`);
  if ("requiresUserInput" in feature && typeof feature.requiresUserInput !== "boolean") {
    fail(`${label}: requiresUserInput debe ser boolean cuando existe.`);
  }

  if (!Array.isArray(feature.dependsOn)) {
    fail(`${label}: dependsOn debe ser un array.`);
  } else {
    if (new Set(feature.dependsOn).size !== feature.dependsOn.length) {
      fail(`${label}: dependsOn contiene dependencias duplicadas.`);
    }
    for (const dependency of feature.dependsOn) {
      if (!isNonEmptyString(dependency)) fail(`${label}: dependsOn contiene un ID inválido.`);
      if (dependency === feature.id) fail(`${label}: no puede depender de sí misma.`);
    }
  }

  for (const field of ["acceptanceCriteria", "verification", "docs"]) {
    if (!Array.isArray(feature[field]) || feature[field].length === 0) {
      fail(`${label}: ${field} debe ser un array no vacío.`);
    } else if (feature[field].some((item) => !isNonEmptyString(item))) {
      fail(`${label}: ${field} solo puede contener strings no vacíos.`);
    }
  }

  if (Array.isArray(feature.docs)) {
    for (const documentPath of feature.docs) {
      if (isNonEmptyString(documentPath) && !existsSync(path.join(rootDir, documentPath))) {
        fail(`${label}: el documento enlazado no existe (${documentPath}).`);
      }
    }
  }

  if (feature.status === "done") {
    if (!isObject(feature.approval)) {
      fail(`${label}: done requiere un objeto approval.`);
    } else {
      if (feature.approval.by !== "user") fail(`${label}: approval.by debe ser user.`);
      if (!isDate(feature.approval.date)) fail(`${label}: approval.date debe tener formato YYYY-MM-DD.`);
      if (!isNonEmptyString(feature.approval.confirmation)) {
        fail(`${label}: approval.confirmation debe registrar la confirmación explícita.`);
      }
    }
  } else if (feature.approval !== null) {
    fail(`${label}: approval debe ser null hasta que el usuario marque la feature como done.`);
  }

  if (feature.status === "blocked" && !isNonEmptyString(feature.blocker)) {
    fail(`${label}: blocked requiere blocker con la causa y lo necesario para desbloquear.`);
  }
  if (feature.status !== "blocked" && "blocker" in feature) {
    fail(`${label}: blocker debe eliminarse al salir de blocked.`);
  }
});

for (const feature of features) {
  if (!Array.isArray(feature.dependsOn)) continue;
  for (const dependency of feature.dependsOn) {
    if (!byId.has(dependency)) fail(`${feature.id}: dependencia inexistente (${dependency}).`);
  }
}

const visitState = new Map();
const visit = (id, trail = []) => {
  if (visitState.get(id) === "done") return;
  if (visitState.get(id) === "visiting") {
    fail(`Dependencias circulares: ${[...trail, id].join(" → ")}.`);
    return;
  }

  const feature = byId.get(id);
  if (!feature) return;
  visitState.set(id, "visiting");
  for (const dependency of feature.dependsOn ?? []) visit(dependency, [...trail, id]);
  visitState.set(id, "done");
};

for (const feature of features) visit(feature.id);

const inProgress = features.filter((feature) => feature.status === "in_progress");
if (inProgress.length > 1) {
  fail(`Solo puede haber una feature in_progress; hay ${inProgress.length}.`);
}

const currentId = backlog.currentFeatureId;
if (currentId !== null) {
  if (!isNonEmptyString(currentId) || !byId.has(currentId)) {
    fail(`currentFeatureId apunta a una feature inexistente (${currentId}).`);
  } else {
    const current = byId.get(currentId);
    if (!activeStatuses.has(current.status)) {
      fail(`currentFeatureId ${currentId} requiere estado in_progress, blocked o review; actual: ${current.status}.`);
    }
  }
}

if (inProgress.length === 1 && currentId !== inProgress[0].id) {
  fail(`currentFeatureId debe ser ${inProgress[0].id} mientras esa feature está in_progress.`);
}

if (errors.length > 0) {
  console.error(`features_list.json inválido (${errors.length} error/es):`);
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log(
  `features_list.json OK: ${features.length} features; actual=${currentId ?? "ninguna"}; in_progress=${inProgress.length}.`,
);
