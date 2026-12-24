// Opens a photo from the grid larger, uncropped, with its place, camera and settings underneath.
// Without JavaScript the photos are plain links to the full image.
(() => {
    const grid = document.querySelector(".photo-grid");
    const viewer = document.querySelector(".photo-viewer");
    if (!grid || !viewer || !viewer.showModal) return;

    const image = viewer.querySelector("img");
    const info = viewer.querySelector(".photo-viewer-info");

    grid.addEventListener("click", (event) => {
        const photo = event.target.closest(".photo");
        // Ctrl, Cmd and Shift clicks still open the photo in a new tab or window.
        if (!photo || event.ctrlKey || event.metaKey || event.shiftKey) return;
        event.preventDefault();

        image.src = photo.href;
        image.alt = photo.querySelector("img").alt;
        info.innerHTML = photo.querySelector(".photo-info")?.innerHTML ?? "";
        viewer.showModal();
    });

    // Esc closes it too: the browser does that for us.
    viewer.addEventListener("click", (event) => {
        if (event.target !== image && !info.contains(event.target)) viewer.close();
    });

    // Clear the photo so the last one doesn't flash up when the next is opened.
    viewer.addEventListener("close", () => image.removeAttribute("src"));
})();
