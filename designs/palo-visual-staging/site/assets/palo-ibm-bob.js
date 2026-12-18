const promptStatus = document.getElementById("bob-copy-status");
const copyButtons = document.querySelectorAll("[data-bob-copy]");

if (navigator.clipboard) {
    for (const button of copyButtons) {
        button.hidden = false;
        button.addEventListener("click", async () => {
            const target = document.getElementById(button.dataset.bobCopy);
            try {
                await navigator.clipboard.writeText(target.textContent.trim());
                button.textContent = "Copied";
                promptStatus.textContent = "Copied to the clipboard.";
            } catch {
                button.textContent = "Select text to copy";
                promptStatus.textContent = "Select the text above and copy it manually.";
            }
        });
    }
}
