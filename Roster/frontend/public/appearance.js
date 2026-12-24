// Apply the saved palette before the first paint, even on a direct link.
try {
  if (localStorage.getItem("roster.theme") === "light") {
    document.documentElement.dataset.theme = "light";
    document.querySelector('meta[name="theme-color"]').content = "#f7f8fb";
  }
} catch {
  // Browser storage may be disabled. The switch still works in this tab.
}
