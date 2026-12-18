(function () {
    "use strict";

    function boot() {
        const stakeholder = document.getElementById("map-stakeholder");
        const phase = document.getElementById("map-phase");
        const status = document.getElementById("map-status");
        const evidence = document.getElementById("map-evidence-class");
        const reset = document.getElementById("map-reset");
        const count = document.getElementById("map-count");
        const empty = document.getElementById("map-empty");
        const mapHeading = document.getElementById("map-title");
        const steps = document.querySelectorAll("[data-atlas-phase]");
        const groups = document.querySelectorAll(".intent-group");
        const routes = document.querySelectorAll("[data-map-route]");
        const rows = document.querySelectorAll("[data-map-row]");

        function matches(route) {
            return (!stakeholder.value || route.dataset.stakeholder === stakeholder.value) &&
                (!phase.value || route.dataset.phase === phase.value) &&
                (!status.value || route.dataset.status === status.value) &&
                (!evidence.value || route.dataset.evidenceClass === evidence.value);
        }

        function update() {
            const visibleIds = new Set();
            routes.forEach(route => {
                route.hidden = !matches(route);
                if (!route.hidden) visibleIds.add(route.dataset.routeId);
            });
            groups.forEach(group => {
                group.hidden = !group.querySelector("[data-map-route]:not([hidden])");
            });
            rows.forEach(row => {
                row.hidden = !visibleIds.has(row.dataset.routeId);
            });
            steps.forEach(step => {
                if (step.dataset.atlasPhase === phase.value) step.setAttribute("aria-current", "step");
                else step.removeAttribute("aria-current");
            });
            count.textContent = visibleIds.size + (visibleIds.size === 1 ? " route shown" : " routes shown");
            empty.classList.toggle("is-visible", visibleIds.size === 0);
            document.documentElement.dataset.platformMapResults = String(visibleIds.size);
        }

        function selectFromLocation() {
            const requested = new URLSearchParams(location.search).get("phase");
            const valid = Array.from(phase.options).some(option => option.value === requested);
            phase.value = valid ? requested : "";
            update();
        }

        function syncPhaseUrl(moveToMap) {
            const url = new URL(location.href);
            if (phase.value) url.searchParams.set("phase", phase.value);
            else url.searchParams.delete("phase");
            if (moveToMap) {
                url.hash = "navigation-map";
                if (url.href !== location.href) history.pushState(null, "", url);
            } else if (url.href !== location.href) {
                history.replaceState(null, "", url);
            }
        }

        [stakeholder, status, evidence].forEach(control => control.addEventListener("change", update));
        phase.addEventListener("change", () => {
            syncPhaseUrl(false);
            update();
        });
        reset.addEventListener("click", () => {
            [stakeholder, phase, status, evidence].forEach(control => { control.value = ""; });
            syncPhaseUrl(false);
            update();
            stakeholder.focus();
        });
        steps.forEach(step => {
            step.addEventListener("click", event => {
                if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                event.preventDefault();
                phase.value = step.dataset.atlasPhase;
                syncPhaseUrl(true);
                update();
                mapHeading.focus({ preventScroll: true });
                mapHeading.scrollIntoView({ block: "start" });
            });
        });
        window.addEventListener("popstate", selectFromLocation);
        selectFromLocation();
    }

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
    else boot();
}());
