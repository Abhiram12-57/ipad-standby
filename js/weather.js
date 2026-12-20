(function (app) {
    "use strict";
    var url = "https://api.open-meteo.com/v1/forecast?latitude=17.385&longitude=78.4867" +
        "&timezone=Asia%2FKolkata&forecast_days=4" +
        "&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m" +
        "&daily=temperature_2m_max,temperature_2m_min,weather_code,sunrise,sunset" +
        "&forecast_hours=24&hourly=temperature_2m,weather_code";
    var key = "standby.weather.v1";
    var cache = app.read(key, null);
    var current = app.el("weather-current");
    var status = app.el("weather-status");
    var card = app.el("weather");
    var description = app.el("weather-condition");
    var range = app.el("weather-range");
    var detail, forecast, hourly;
    var visible = false, summaryVisible = false, expanded = false, rendered;
    var next = Date.now() + 1500;
    var interval = 30 * 60000;
    var request, failed = false;

    function numeric(value, units) {
        return typeof value === "number" && isFinite(value) ? Math.round(value) + units : "—";
    }
    function condition(code) {
        if (typeof code !== "number") { return "Condition unavailable"; }
        if (code === 0) { return "Clear"; }
        if (code <= 3) { return ["Clear", "Mainly clear", "Partly cloudy", "Overcast"][code]; }
        if (code === 45 || code === 48) { return "Fog"; }
        if (code <= 57) { return "Drizzle"; }
        if (code <= 67) { return "Rain"; }
        if (code <= 77) { return "Snow"; }
        if (code <= 82) { return "Showers"; }
        if (code <= 86) { return "Snow showers"; }
        return "Thunderstorms";
    }
    function usable(data) {
        return data && data.current && typeof data.current.temperature_2m === "number" &&
            data.daily && Array.isArray(data.daily.time) && data.daily.time.length &&
            ["temperature_2m_max", "temperature_2m_min", "weather_code", "sunrise", "sunset"].every(function (name) {
                return Array.isArray(data.daily[name]);
            });
    }
    function payload() { return cache && usable(cache.data) ? cache.data : null; }
    function summary(now) {
        var data = payload();
        if (!summaryVisible) { return; }
        if (!data) {
            app.write(status, failed ? "Weather unavailable" : "Awaiting weather");
            return;
        }
        var c = data.current, d = data.daily, code = c.weather_code;
        var sky = code === 0 || code === 1 ? "clear" : code >= 51 ? "rain" : "cloud";
        if (card.getAttribute("data-sky") !== sky) { card.setAttribute("data-sky", sky); }
        app.write(current, numeric(c.temperature_2m, "°"));
        app.write(description, condition(code));
        app.write(range, "H " + numeric(d.temperature_2m_max[0], "°") + " · L " + numeric(d.temperature_2m_min[0], "°"));
        app.write(status, (failed || now - cache.stamp >= interval ? "Stale · " : "Updated ") +
            new Date(cache.stamp).toLocaleString());
    }
    function renderDetails() {
        var data = payload();
        if (!expanded || !detail || rendered === cache) { return; }
        rendered = cache;
        forecast.textContent = hourly.textContent = "";
        if (!data) {
            app.write(detail, "Weather details unavailable.");
            return;
        }
        var c = data.current, d = data.daily, h = data.hourly;
        var i, count = 0;
        app.write(detail, "Feels like " + numeric(c.apparent_temperature, "°C") + " · Humidity " +
            numeric(c.relative_humidity_2m, "%") + " · Wind " + numeric(c.wind_speed_10m, " km/h") +
            " · Sunrise " + (d.sunrise[0] || "").slice(11) + " · Sunset " + (d.sunset[0] || "").slice(11));
        for (i = 0; i < Math.min(d.time.length, 4); i += 1) {
            app.make("li", (i ? d.time[i] : "Today") + " · " + condition(d.weather_code[i]) + " · " +
                numeric(d.temperature_2m_max[i], "°") + " / " + numeric(d.temperature_2m_min[i], "°"), forecast);
        }
        if (h && Array.isArray(h.time) && Array.isArray(h.temperature_2m) && Array.isArray(h.weather_code)) {
            for (i = 0; i < h.time.length && count < 12; i += 1) {
                if (h.time[i] < (c.time || "").slice(0, 13)) { continue; }
                app.make("li", h.time[i].slice(11) + " · " + numeric(h.temperature_2m[i], "°") +
                    " · " + condition(h.weather_code[i]), hourly);
                count += 1;
            }
        }
        if (!count) { app.make("li", "Hourly forecast unavailable", hourly); }
    }
    function load(now) {
        if (request || !visible) { return; }
        next = now + interval;
        var xhr;
        function finish() {
            if (request !== xhr) { return; }
            request = null;
            summary(Date.now());
            renderDetails();
            app.refresh();
        }
        try {
            xhr = request = new XMLHttpRequest();
            xhr.open("GET", url, true);
            xhr.timeout = 12000;
            xhr.onload = function () {
                if (request !== xhr) { return; }
                var data;
                try { data = JSON.parse(xhr.responseText); } catch (error) { data = null; }
                failed = xhr.status !== 200 || !usable(data);
                if (!failed) {
                    cache = {stamp:Date.now(), data:data};
                    app.store(key, cache);
                }
                finish();
            };
            xhr.onerror = xhr.ontimeout = function () {
                if (request === xhr) { failed = true; finish(); }
            };
            xhr.send();
        } catch (error) {
            failed = true;
            if (xhr) { finish(); }
            else { request = null; summary(now); renderDetails(); }
        }
    }
    app.weatherDisplay = function (enabled, showCard, showDetail) {
        var xhr;
        visible = enabled;
        summaryVisible = showCard;
        expanded = showDetail;
        if (!enabled && request) {
            xhr = request;
            request = null;
            if (xhr.abort) { xhr.abort(); }
            next = Math.min(next, Date.now() + 1500);
        }
        if (showDetail && !detail) {
            app.el("weather-detail").innerHTML = app.el("weather-template").textContent;
            detail = app.el("weather-details");
            forecast = app.el("weather-forecast");
            hourly = app.el("weather-hourly");
            app.el("weather-retry").onclick = function () { load(Date.now()); };
            if (payload() && !payload().hourly) { next = Date.now(); }
        }
        summary(Date.now());
        renderDetails();
    };
    app.weatherTick = function (now) {
        if (!visible) { return Infinity; }
        if (now >= next) { summary(now); load(now); }
        return next;
    };
    app.weatherSummary = function (now) {
        var data = payload();
        if (!data) { return failed ? "Weather unavailable" : ""; }
        return "Hyderabad · " + numeric(data.current.temperature_2m, "°") + " · " + condition(data.current.weather_code) +
            (failed || now - cache.stamp >= interval ? " · Stale" : "");
    };
    app.ghostWeather = function (now) {
        var data = payload();
        if (!data || failed || now < cache.stamp || now - cache.stamp >= interval) { return ""; }
        var code = data.current.weather_code;
        if (typeof code === "number" && (code >= 51 && code <= 67 || code >= 80 && code <= 82 || code >= 95)) { return "rain"; }
        if (typeof data.current.wind_speed_10m === "number" && data.current.wind_speed_10m >= 20) { return "wind"; }
        if (data.current.temperature_2m <= 17) { return "cold"; }
        return "";
    };
    app.weatherDiagnostic = function () {
        return payload() ? new Date(cache.stamp).toLocaleString() + (failed ? " (stale)" : "") : "No cached weather";
    };
    if (payload() && Date.now() >= cache.stamp && Date.now() < cache.stamp + interval) { next = cache.stamp + interval; }
}(window.Dashboard));
