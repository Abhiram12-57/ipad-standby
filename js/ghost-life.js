(function (app) {
    "use strict";
    var world = app.el("ghost-world"), clock = app.el("clock"), status = app.el("ghost-life-status");
    var collection = app.el("ghost-collection");
    var key = "standby.ghost.life.v1", state = app.read(key, null);
    var dirty = false, savedAt = 0, rendered = "", phaseNames = {
        morning:"Morning", day:"Afternoon", evening:"Evening", night:"Night"
    };

    function ordinal(day) {
        if (typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day)) { return NaN; }
        var parts = day.split("-");
        return Math.floor(Date.UTC(+parts[0], +parts[1] - 1, +parts[2]) / 86400000);
    }

    function save(force) {
        if (dirty && (force || Date.now() - savedAt >= 60000)) {
            if (app.store(key, state)) { dirty = false; savedAt = Date.now(); }
        }
    }

    function ensure(now) {
        var today = app.dateKey(now);
        if (!state || !isFinite(ordinal(state.born)) || !isFinite(ordinal(state.day)) ||
                typeof state.completed !== "number" || !isFinite(state.completed) || state.completed < 0 ||
                !state.routines || typeof state.routines !== "object" ||
                !state.scores || typeof state.scores !== "object") {
            state = {born:today, day:today, completed:0, routines:{}, scores:{}, celebrated:1};
            dirty = true;
            save(true);
        }
        if (state.day !== today) {
            var continuedNight = ordinal(today) - ordinal(state.day) === 1 && state.routines.night && phase(now) === "night";
            state.day = today;
            state.routines = continuedNight ? {night:true} : {};
            dirty = true;
            save(true);
        }
        return Math.max(1, ordinal(today) - ordinal(state.born) + 1);
    }

    function phase(now) {
        var time = app.pad(now.getHours()) + ":" + app.pad(now.getMinutes());
        var start = app.settings.nightstart, end = app.settings.nightend;
        var night = start < end ? time >= start && time < end : start !== end && (time >= start || time < end);
        return night ? "night" : now.getHours() < 12 ? "morning" : now.getHours() < 18 ? "day" : "evening";
    }

    function level(age) {
        return age >= 7 ? 4 : age >= 4 ? 3 : age >= 2 ? 2 : 1;
    }

    function sync(now, enabled) {
        if (!enabled) {
            var wasVisible = !world.hidden;
            world.hidden = true;
            clock.removeAttribute("data-ghost-phase");
            rendered = "";
            save(wasVisible || document.hidden || document.webkitHidden);
            return;
        }
        var age = ensure(now), current = phase(now), rank = level(age);
        var token = current + ":" + age + ":" + rank;
        if (token !== rendered) {
            rendered = token;
            world.setAttribute("data-phase", current);
            world.setAttribute("data-level", String(rank));
            clock.setAttribute("data-ghost-phase", current);
            collection.hidden = rank < 2;
            status.textContent = "Day " + age + " · " + phaseNames[current] + " · " +
                ["Apprentice", "Tinkerer", "Clockkeeper", "Master engineer"][rank - 1];
        }
        world.hidden = false;
        save(false);
    }

    function routine(now) {
        var rank = level(ensure(now)), current = phase(now);
        if (!state.routines[current]) { return "life-" + current; }
        if (rank > (state.celebrated || 1) && current !== "night") { return "life-milestone"; }
        return "";
    }

    function record(name, tapped) {
        if (name === "drift" || name === "life-rest" || name === "celebrate") { return; }
        var now = new Date();
        var age = ensure(now);
        if (name === "life-milestone") {
            state.celebrated = level(age);
            dirty = true;
            save(true);
            return;
        }
        if (name.indexOf("life-") === 0) {
            var routineName = name.slice(5);
            if (Object.prototype.hasOwnProperty.call(phaseNames, routineName) && phase(now) === routineName) {
                state.routines[routineName] = true;
                dirty = true;
                save(true);
            }
            return;
        }
        state.completed += 1;
        var count = Object.prototype.hasOwnProperty.call(state.scores, name) && typeof state.scores[name] === "number" ? state.scores[name] : 0;
        state.scores[name] = count + (tapped ? 3 : 1);
        dirty = true;
        save(false);
    }

    function favorite() {
        if (!state || state.completed < 10) { return ""; }
        var best = "", score = 2;
        Object.keys(state.scores).forEach(function (name) {
            var count = state.scores[name];
            if (typeof count === "number" && count > score) { score = count; best = name; }
        });
        return best;
    }

    app.ghostLife = {phase:phase, sync:sync, routine:routine, record:record, favorite:favorite};
    window.addEventListener("pagehide", function () { save(true); }, false);
}(window.Dashboard));
