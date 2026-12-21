(function (app) {
    "use strict";
    var fields = {};
    var wardrobeNames = {
        auto:"Random outfit each day", engineer:"Original ghost engineer",
        doom:"Doctor Doom (Marvel)", thor:"Thor (Marvel)", ironman:"Iron Man (Marvel)", batman:"Batman (DC)",
        spiderman:"Spider-Man (Marvel)", strange:"Doctor Strange (Marvel)", moonknight:"Moon Knight (Marvel)", ghostrider:"Ghost Rider (Marvel)",
        blackpanther:"Black Panther (Marvel)", loki:"Loki (Marvel)", venom:"Venom (Marvel)", silversurfer:"Silver Surfer (Marvel)",
        superman:"Superman (DC)", flash:"Flash (DC)", greenlantern:"Green Lantern (DC)", aquaman:"Aquaman (DC)", wonderwoman:"Wonder Woman (DC)", joker:"Joker (DC)",
        cryo:"Cryo Sovereign (Genshin-inspired)", electro:"Electro Stormblade (Genshin-inspired)", hydro:"Hydro Duelist (Genshin-inspired)", anemo:"Anemo Bard (Genshin-inspired)",
        geo:"Geo Sentinel (Genshin-inspired)", pyro:"Pyro Champion (Genshin-inspired)", dendro:"Dendro Artificer (Genshin-inspired)", abyss:"Abyss Mage (Genshin-inspired)",
        vader:"Darth Vader (Star Wars-inspired)", jedi:"Jedi (Star Wars-inspired)", indy:"Indiana Jones (film-inspired)", neo:"Neo (Matrix-inspired)",
        ghostbusters:"Ghostbusters (film-inspired)", roadwarrior:"Road Warrior (Mad Max-inspired)"
    };
    var groups = [
        ["Clock", [
            ["face", "Default face", "standby", {standby:"StandBy Digital",flip:"Animated Flip",static:"Classic Static Flip",analog:"Analog",night:"Night Clock",minimal:"Minimal Clock",smart:"Smart StandBy"}],
            ["format", "Time format", "12", {"12":"12-hour","24":"24-hour"}],
            ["seconds", "Show seconds", false], ["showdate", "Show date", true],
            ["weekday", "Show weekday", true], ["meridiem", "Show AM/PM", true], ["leading", "Leading zero", true],
            ["clocksize", "Clock size", "100", {"100":"Full","85":"Large","70":"Medium"}],
            ["clockcolor", "Clock colour", "default", {default:"Default",white:"White",skyblue:"Blue",orange:"Amber",lightgreen:"Green"}],
            ["animation", "Flip animation", "lite", {off:"Off",lite:"Lite",real:"Realistic"}]
        ]],
        ["Appearance", [
            ["theme", "Appearance", "dark", {dark:"Dark",light:"Light",night:"Red night",auto:"Automatic day/night"}],
            ["nightstart", "Night begins", "22:00", "time"], ["nightend", "Night ends", "06:00", "time"],
            ["dim", "Interface dimming", "0", {"0":"Off","20":"20%","40":"40%","60":"60%"}],
            ["nightdim", "Night dimming", "20", {"0":"Off","20":"20%","40":"40%","60":"60%"}],
            ["accent", "Accent hex colour", "#0a84ff", "color-text"]
        ]],
        ["Dashboard", [
            ["widget-calendar", "Show calendar", true], ["widget-weather", "Show weather", true],
            ["smartWeather", "Weather in Smart StandBy", false],
            ["ghostPet", "Show ghost companion", true],
            ["landing", "Default launch screen", "home", {home:"Dashboard",calendar:"Calendar",weather:"Weather",standby:"Fullscreen StandBy"}]
        ]],
        ["Ghost life", [["ghostBirthday", "Birthday (MM-DD)", "", "month-day"], ["ghostAnniversary", "Anniversary (MM-DD)", "", "month-day"]]],
        ["Ghost wardrobe", [["ghostCostume", "Outfit", "auto", wardrobeNames]]],
        ["Performance", [["performance", "Performance", "lite", {lite:"Ultra Lite",balanced:"Balanced",enhanced:"Enhanced"}]]]
    ];
    var key = "standby.display.v3";
    var settings = {};
    var shade, accent, style;
    var storageStatus, lastSave;

    app.el = function (id) { return document.getElementById(id); };
    app.pad = function (value) { return value < 10 ? "0" + value : String(value); };
    app.write = function (node, value) {
        if (node && node.textContent !== value) { node.textContent = value; }
    };
    app.read = function (name, fallback) {
        try {
            var value = JSON.parse(window.localStorage.getItem(name));
            return value === null ? fallback : value;
        } catch (error) { return fallback; }
    };
    app.store = function (name, value) {
        try {
            var json = JSON.stringify(value);
            if (window.localStorage.getItem(name) !== json) { window.localStorage.setItem(name, json); }
            return true;
        } catch (error) { return false; }
    };
    app.dateKey = function (date) {
        return date.getFullYear() + "-" + app.pad(date.getMonth() + 1) + "-" + app.pad(date.getDate());
    };
    app.timeValue = function (value) { return /^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(value); };
    app.localDate = function (keyValue, time) {
        if (!/^\d{4}-\d\d-\d\d$/.test(keyValue) || (time && !app.timeValue(time))) { return null; }
        var p = keyValue.split("-");
        var t = (time || "00:00").split(":");
        var date = new Date(+p[0], +p[1] - 1, +p[2], +t[0], +t[1]);
        return app.dateKey(date) === keyValue ? date : null;
    };
    app.make = function (tag, text, parent) {
        var node = document.createElement(tag);
        if (text) { node.textContent = text; }
        if (parent) { parent.appendChild(node); }
        return node;
    };
    function eachField(visit) {
        groups.forEach(function (group) { group[1].forEach(visit); });
    }
    function validate(def, value) {
        var fallback = def[2], options = def[3];
        if (typeof fallback === "boolean") { return typeof value === "boolean" ? value : fallback; }
        if (options === "time") { return app.timeValue(value) ? value : fallback; }
        if (options === "month-day") { return typeof value === "string" && /^\d\d-\d\d$/.test(value) && app.localDate("2000-" + value, "") ? value : fallback; }
        if (options === "color-text") { return /^#[0-9a-f]{6}$/i.test(value) ? value : fallback; }
        return typeof value === "string" && Object.prototype.hasOwnProperty.call(options, value) ? value : fallback;
    }
    function updateField(name) {
        var field = fields[name];
        if (!field) { return; }
        if (field.type === "checkbox") { field.checked = settings[name]; }
        else { field.value = settings[name]; }
    }
    function load(prefs) {
        if (!prefs || typeof prefs !== "object" || Array.isArray(prefs)) { prefs = {}; }
        eachField(function (def) {
            var value = prefs[def[0]];
            if (def[0] === "face" && value === "red") { value = "night"; }
            if (def[0] === "landing" && value === "clock") { value = "standby"; }
            settings[def[0]] = validate(def, value);
            updateField(def[0]);
        });
    }
    function save() {
        lastSave = app.store(key, settings);
        if (storageStatus) { storageStatus.textContent = lastSave ? "Preferences saved on this device." : "Preferences apply for this session."; }
        if (app.configure) { app.configure(); }
        return lastSave;
    }
    function merge(changes) {
        eachField(function (def) {
            var name = def[0];
            if (Object.prototype.hasOwnProperty.call(changes, name)) {
                settings[name] = validate(def, changes[name]);
                updateField(name);
            }
        });
        return save();
    }
    shade = app.el("shade");
    accent = app.el("accent-style");
    var old = app.read("standby.preferences.v1", {});
    var saved = app.read(key, null);
    if (!old || typeof old !== "object" || Array.isArray(old)) { old = {}; }
    if (!saved || typeof saved !== "object" || Array.isArray(saved)) { saved = null; }
    if (!saved) {
        if (old.face === "red") { old.face = "night"; }
        if (old.face === "flip") { old.face = "static"; }
        if (old.mode === "analog" && (!old.face || old.face === "standby")) { old.face = "analog"; }
        if (old.landing === "clock") { old.landing = "standby"; }
    }
    load(saved || old);
    app.settings = settings;
    app.wardrobeNames = wardrobeNames;
    app.setFace = function (value) { merge({face:value}); };
    app.faces = groups[0][1][0][3];
    app.faceNames = Object.keys(app.faces);
    app.appearance = function (date) {
        var time = app.pad(date.getHours()) + ":" + app.pad(date.getMinutes());
        var start = settings.nightstart, end = settings.nightend;
        var night = start < end ? time >= start && time < end : start !== end && (time >= start || time < end);
        var theme = settings.theme === "auto" ? (night ? "night" : "light") : settings.theme;
        var dim = theme === "night" || (app.view() === "clock" && settings.face === "night") ? Math.max(+settings.nightdim, +settings.dim) : +settings.dim;
        var token = [theme, settings.performance, dim, settings.accent].join(" ");
        if (token === style) { return; }
        style = token;
        document.body.className = theme + " " + settings.performance;
        shade.style.opacity = dim / 100;
        shade.hidden = !dim;
        accent.textContent = "button:focus,select:focus,input:focus{outline-color:" + settings.accent +
            "}nav [aria-current],.open-widget{color:" + settings.accent + "}";
    };

    app.initSettings = function () {
        var root = app.el("settings");
        if (root.firstChild) {
            if (app.ghostLife) { app.ghostLife.refreshJournal(); }
            if (app.ghostWardrobe) { app.ghostWardrobe.refreshPreview(); }
            return;
        }
        var fragment = document.createDocumentFragment();
        function section(name) {
            var group = app.make("section", "", fragment);
            group.className = "settings-group";
            app.make("h3", name, group);
            var list = app.make("div", "", group);
            list.className = "settings-list";
            return list;
        }
        function control(label, text, parent, fn) {
            var button = app.make("button", text, parent);
            if (label) { button.id = label; }
            button.onclick = fn;
            return button;
        }
        function decorateSwitch(field) {
            var track = app.make("span", "", field.parentNode);
            track.className = "switch-track";
            track.setAttribute("aria-hidden", "true");
        }
        function row(def, parent) {
            var name = def[0], options = def[3], label = app.make("label", "", parent);
            label.className = "settings-row";
            app.make("span", def[1], label);
            var field;
            if (options && typeof options === "object") {
                field = app.make("select", "", label);
                Object.keys(options).forEach(function (value) {
                    app.make("option", options[value], field).value = value;
                });
            } else {
                field = app.make("input", "", label);
                if (typeof def[2] === "boolean") { field.type = "checkbox"; field.className = "switch"; decorateSwitch(field); }
                else if (options === "time") { field.type = "time"; field.placeholder = "HH:MM"; }
                else if (options === "month-day") { field.type = "text"; field.placeholder = "MM-DD"; field.maxLength = 5; field.size = 6; }
                else { field.maxLength = 7; field.size = 8; }
            }
            field.id = name;
            fields[name] = field;
            updateField(name);
            field.onchange = function () {
                settings[name] = validate(def, field.type === "checkbox" ? field.checked : field.value);
                updateField(name);
                if (name === "landing") { launch.checked = field.value === "standby"; }
                save();
                if (name === "ghostCostume" && app.ghostWardrobe) { app.ghostWardrobe.refreshPreview(); }
            };
        }
        var launch, preview, json, status, diagnostic;
        groups.forEach(function (group) {
            var list = section(group[0]);
            group[1].forEach(function (def) { row(def, list); });
            if (group[0] === "Clock") {
                control("preview-animation", "Preview animation", list, function () { app.previewFlip(preview); });
                preview = app.make("span", "", list);
                preview.id = "preview-flip";
                preview.className = "flip-preview";
            }
            if (group[0] === "Dashboard") {
                var label = app.make("label", "", list);
                label.className = "settings-row";
                app.make("span", "Launch directly into StandBy", label);
                launch = app.make("input", "", label);
                launch.type = "checkbox";
                launch.className = "switch";
                decorateSwitch(launch);
                launch.checked = settings.landing === "standby";
                launch.onchange = function () { merge({landing:launch.checked ? "standby" : "home"}); };
                control("restore-layout", "Reset dashboard layout", list, function () {
                    merge({"widget-calendar":true,"widget-weather":true,smartWeather:false});
                });
            }
            if (group[0] === "Performance") {
                control("old-ipad", "Best for old iPad", list, function () {
                    merge({performance:"lite",theme:"dark",dim:"0",seconds:false,face:"flip",
                        animation:"lite",showdate:false,weekday:false,meridiem:false,landing:"standby",smartWeather:false});
                    launch.checked = true;
                });
            }
            if (group[0] === "Ghost life") {
                var lifeSummary = app.make("p", "", list);
                lifeSummary.id = "ghost-life-summary";
                lifeSummary.className = "ghost-journal-summary";
                var journal = app.make("pre", "", list);
                journal.id = "ghost-journal";
                journal.className = "ghost-journal";
                journal.hidden = true;
                control("ghost-journal-toggle", "Open ghost diary", list, function () {
                    journal.hidden = !journal.hidden;
                    app.write(this, journal.hidden ? "Open ghost diary" : "Close ghost diary");
                    if (app.ghostLife) { app.ghostLife.refreshJournal(); }
                });
            }
            if (group[0] === "Ghost wardrobe") {
                var previewBox = app.make("div", "", list);
                previewBox.className = "wardrobe-preview-box";
                var costumePreview = app.make("div", "", previewBox);
                costumePreview.className = "wardrobe-preview";
                costumePreview.id = "wardrobe-preview";
                var costumeLabel = app.make("p", "", previewBox);
                costumeLabel.id = "wardrobe-preview-label";
            }
        });
        var data = section("Data");
        json = app.make("textarea", "", data);
        json.id = "settings-json";
        json.rows = 4;
        json.setAttribute("aria-label", "Preferences and calendar JSON");
        control("export-settings", "Export data", data, function () {
            json.value = JSON.stringify({version:3,preferences:settings,events:app.events()}, null, 2);
            json.select();
            status.textContent = "Copy this JSON to back up your data.";
        });
        control("import-settings", "Import data", data, function () {
            var backup, imported, persisted;
            try { backup = JSON.parse(json.value); } catch (error) { backup = null; }
            if (!backup || typeof backup !== "object" || Array.isArray(backup) ||
                (backup.preferences !== undefined && (!backup.preferences || typeof backup.preferences !== "object" || Array.isArray(backup.preferences))) ||
                (backup.events !== undefined && !app.validEvents(backup.events))) {
                status.textContent = "This backup could not be read or contains invalid events.";
                return;
            }
            if (backup.events !== undefined && !window.confirm("Replace calendar events with this backup?")) { return; }
            imported = backup.events === undefined || app.replaceEvents(backup.events);
            load(backup.preferences || backup);
            launch.checked = settings.landing === "standby";
            persisted = save();
            status.textContent = imported && persisted ? "Data imported." : "Data imported in this session. Storage could not save all changes.";
        });
        control("reset-settings", "Reset preferences", data, function () {
            if (!window.confirm("Restore default preferences? Calendar events will be kept.")) { return; }
            load({});
            launch.checked = false;
            save();
        });
        status = app.make("p", "", data);
        status.className = "status";
        status.setAttribute("role", "status");
        var about = section("About");
        app.make("p", "StandBy Smart Display 3.0.1", about);
        storageStatus = app.make("p", lastSave === false ? "Preferences apply for this session." : "", about);
        storageStatus.id = "storage-status";
        storageStatus.className = "status";
        control("run-diagnostics", "Run diagnostics", about, function () {
            var writable = app.store("standby.display.test", true);
            if (writable) {
                try { window.localStorage.removeItem("standby.display.test"); } catch (error) { writable = false; }
            }
            var report = window.StandByDiagnostics;
            diagnostic.textContent = [
                "Viewport: " + window.innerWidth + " × " + window.innerHeight,
                "Home Screen mode: " + (navigator.standalone === true ? "Yes" : "No"),
                "Selected face: " + app.settings.face,
                "Last fullscreen: " + report.status + (report.face ? " (" + report.face + ")" : ""),
                "Clock container: " + report.size,
                "Missing clock elements: " + (report.missing || "Unknown"),
                "Recent errors: " + (report.errors.join(" | ") || "None"),
                "Flip transforms: " + (app.canFlip ? "Available" : "Static fallback"),
                "LocalStorage: " + (writable ? "Writable" : "Unavailable"),
                "Weather: " + app.weatherDiagnostic(),
                "Updated release: physical iOS 9 verification pending"
            ].join("\n");
        });
        diagnostic = app.make("pre", "", about);
        diagnostic.id = "diagnostics";
        diagnostic.className = "status";
        root.appendChild(fragment);
        if (app.ghostLife) { app.ghostLife.refreshJournal(); }
        if (app.ghostWardrobe) { app.ghostWardrobe.refreshPreview(); }
    };
}(window.Dashboard = {}));
