const moods = {
  friends: {
    word: "БІРГЕ<br>КҮШТІ!",
    title: "Достар барда — би бар.",
    description: "Бір ән. Бір орта. Естен кетпес кеш.",
  },
  family: {
    word: "БӘРІМІЗ<br>БІРГЕ!",
    title: "Бүкіл отбасы — бір ырғақта.",
    description: "Үлкен де, кіші де өз қимылын тапсын.",
  },
  solo: {
    word: "ЕРКІН<br>БИЛЕ!",
    title: "Бұл сәт — өзің үшін.",
    description: "Әуенге ерік бер. Өзіңше қимылда.",
  },
};
document.querySelectorAll("[data-mood]").forEach((button) =>
  button.addEventListener("click", () => {
    const key = button.dataset.mood,
      mood = moods[key];
    document
      .querySelectorAll("[data-mood]")
      .forEach((item) => item.setAttribute("aria-pressed", String(item === button)));
    document.querySelector(".poster").dataset.theme = key;
    document.querySelector(".poster-word").innerHTML = mood.word;
    document.getElementById("mood-title").textContent = mood.title;
    document.getElementById("mood-description").textContent = mood.description;
  }),
);
document.getElementById("share").addEventListener("click", async () => {
  const status = document.getElementById("share-status");
  try {
    if (navigator.share) {
      await navigator.share({
        title: "Биле-биле! — Кешті бірге қыздыр.",
        text: "Қазақша ән. Бірге биле.",
        url: location.href,
      });
      status.textContent = "";
    } else if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(location.href);
      status.textContent = "Сілтеме көшірілді. Достарыңа жібере аласың!";
    } else {
      status.textContent = "Бөлісу үшін браузердегі сілтемені көшір.";
    }
  } catch (e) {
    if (e.name !== "AbortError") status.textContent = "Бөлісу үшін браузердегі сілтемені көшір.";
  }
});
