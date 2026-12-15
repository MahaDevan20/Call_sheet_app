const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^\d{2}:\d{2}$/;

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

export function isValidTime(value) {
  if (typeof value !== "string" || !TIME_RE.test(value)) return false;
  const [hours, minutes] = value.split(":").map(Number);
  return hours >= 0 && hours <= 23 && minutes >= 0 && minutes <= 59;
}

export function sortByTime(items, field) {
  return [...items].sort((a, b) => {
    const timeA = a[field] || "";
    const timeB = b[field] || "";
    if (timeA < timeB) return -1;
    if (timeA > timeB) return 1;
    return 0;
  });
}

export function validateScene(scene) {
  const errors = [];
  if (!scene || typeof scene !== "object") {
    return { valid: false, errors: ["Scene must be an object."] };
  }
  if (!isNonEmptyString(scene.number)) errors.push("Scene number is required.");
  if (!isNonEmptyString(scene.description)) errors.push("Scene description is required.");
  if (!isValidTime(scene.time)) errors.push("Scene time must be HH:MM (24-hour).");
  return { valid: errors.length === 0, errors };
}

export function validateCastMember(member) {
  const errors = [];
  if (!member || typeof member !== "object") {
    return { valid: false, errors: ["Cast member must be an object."] };
  }
  if (!isNonEmptyString(member.name)) errors.push("Cast name is required.");
  if (!isNonEmptyString(member.character)) errors.push("Character name is required.");
  if (!isValidTime(member.callTime)) errors.push("Cast call time must be HH:MM (24-hour).");
  return { valid: errors.length === 0, errors };
}

export function validateSheet(data) {
  const errors = [];
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return { valid: false, errors: ["Invalid call sheet data."] };
  }
  if (data.v !== 1) errors.push("Unsupported call sheet version.");
  if (typeof data.date !== "string" || !DATE_RE.test(data.date)) {
    errors.push("Shoot date is required (YYYY-MM-DD).");
  }
  if (!isNonEmptyString(data.location)) errors.push("Location is required.");
  if (!isValidTime(data.generalCall)) errors.push("General call time must be HH:MM (24-hour).");

  if (!Array.isArray(data.scenes)) {
    errors.push("Scenes must be a list.");
  } else {
    data.scenes.forEach((scene, index) => {
      const result = validateScene(scene);
      if (!result.valid) {
        errors.push(`Scene ${index + 1}: ${result.errors.join(" ")}`);
      }
    });
  }

  if (!Array.isArray(data.cast)) {
    errors.push("Cast must be a list.");
  } else {
    data.cast.forEach((member, index) => {
      const result = validateCastMember(member);
      if (!result.valid) {
        errors.push(`Cast ${index + 1}: ${result.errors.join(" ")}`);
      }
    });
  }

  return { valid: errors.length === 0, errors };
}

export function encode(data) {
  const bytes = new TextEncoder().encode(JSON.stringify(data));
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

export function decode(text) {
  if (typeof text !== "string" || !text.trim()) return null;
  try {
    const b64 = text.replace(/-/g, "+").replace(/_/g, "/");
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
}
