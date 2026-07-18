/**
 * TodoClima - Lógica del Tablero del Clima
 * API Key de WeatherAPI: 2af9c60a5b054175bf9162229261707
 */

const API_KEY = '2af9c60a5b054175bf9162229261707';
const DEFAULT_CITY = 'Caracas';

// Elementos del DOM
const appBg = document.getElementById('appBg');
const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const geoBtn = document.getElementById('geoBtn');
const suggestionsList = document.getElementById('suggestionsList');
const loadingOverlay = document.getElementById('loadingOverlay');
const errorCard = document.getElementById('errorCard');
const errorTitle = document.getElementById('errorTitle');
const errorMsg = document.getElementById('errorMsg');
const dashboardContent = document.getElementById('dashboardContent');

// Elementos de Clima Actual
const cityName = document.getElementById('cityName');
const currentDate = document.getElementById('currentDate');
const tempNum = document.getElementById('tempNum');
const weatherIcon = document.getElementById('weatherIcon');
const conditionText = document.getElementById('conditionText');

// Elementos de Detalles
const humidityVal = document.getElementById('humidityVal');
const humidityProgress = document.getElementById('humidityProgress');
const windVal = document.getElementById('windVal');
const windDir = document.getElementById('windDir');
const feelsLikeVal = document.getElementById('feelsLikeVal');
const uvVal = document.getElementById('uvVal');
const uvDesc = document.getElementById('uvDesc');
const cloudVal = document.getElementById('cloudVal');
const cloudProgress = document.getElementById('cloudProgress');
const precipVal = document.getElementById('precipVal');
const gustVal = document.getElementById('gustVal');
const pressureVal = document.getElementById('pressureVal');
const visibilityVal = document.getElementById('visibilityVal');

// Contenedores de Pronósticos y Recomendaciones
const recommendationsGrid = document.getElementById('recommendationsGrid');
const hourlyContainer = document.getElementById('hourlyContainer');
const dailyContainer = document.getElementById('dailyContainer');

// Variables de estado
let debounceTimer;
let activeSuggestionIndex = -1;
let currentSuggestions = [];

// Inicialización de la App
document.addEventListener('DOMContentLoaded', () => {
    // Escuchar eventos de búsqueda
    searchInput.addEventListener('input', handleSearchInput);
    searchInput.addEventListener('keydown', handleSearchKeydown);
    searchBtn.addEventListener('click', performSearch);
    geoBtn.addEventListener('click', getUserLocation);

    // Ocultar sugerencias al hacer clic fuera del buscador
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.search-container')) {
            hideSuggestions();
        }
    });

    // Cargar última ciudad guardada o buscar por geolocalización o usar por defecto
    const lastCity = localStorage.getItem('last_searched_city');
    if (lastCity) {
        getWeatherData(lastCity);
    } else {
        // Intentar geolocalización primero
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const query = `${position.coords.latitude},${position.coords.longitude}`;
                getWeatherData(query);
            },
            () => {
                // Fallback a ciudad por defecto si es denegado o falla
                getWeatherData(DEFAULT_CITY);
            }
        );
    }
});

// Mostrar y Ocultar Loader
function showLoader() {
    loadingOverlay.classList.add('show');
    errorCard.classList.add('hidden');
    dashboardContent.style.opacity = '0.4';
}

function hideLoader() {
    loadingOverlay.classList.remove('show');
    dashboardContent.style.opacity = '1';
}

// Mostrar Error
function showError(title, message) {
    hideLoader();
    dashboardContent.classList.add('hidden');
    errorCard.classList.remove('hidden');
    errorTitle.textContent = title;
    errorMsg.textContent = message;
}

// Obtener datos del clima
async function getWeatherData(query) {
    showLoader();
    try {
        const response = await fetch(`https://api.weatherapi.com/v1/forecast.json?key=${API_KEY}&q=${encodeURIComponent(query)}&days=3&lang=es`);

        if (!response.ok) {
            throw new Error('Ciudad no encontrada o error del servidor');
        }

        const data = await response.json();
        if (!data) throw new Error('No se obtuvieron datos válidos.');

        // Guardar en localStorage
        localStorage.setItem('last_searched_city', `${data.location.name}, ${data.location.country}`);

        renderWeather(data);
        hideLoader();
        dashboardContent.classList.remove('hidden');
    } catch (error) {
        console.error(error);
        showError('No se pudo encontrar el clima', 'Verifica el nombre de la ciudad o tu conexión e intenta nuevamente.');
    }
}

// Obtener ubicación del usuario
function getUserLocation() {
    if (navigator.geolocation) {
        showLoader();
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const query = `${position.coords.latitude},${position.coords.longitude}`;
                console.log(query)
                getWeatherData(query);
            },
            (error) => {
                let msg = 'Permiso de ubicación denegado.';
                if (error.code === error.POSITION_UNAVAILABLE) {
                    msg = 'La ubicación no está disponible.';
                } else if (error.code === error.TIMEOUT) {
                    msg = 'Tiempo de espera agotado al obtener ubicación.';
                }
                alert(msg + ' Buscaremos la ciudad por defecto.');
                getWeatherData(DEFAULT_CITY);
            }
        );
    } else {
        alert('Tu navegador no soporta geolocalización.');
        getWeatherData(DEFAULT_CITY);
    }
}

// Manejar entrada de búsqueda con Debounce para autocompletado
function handleSearchInput(e) {
    const value = e.target.value.trim();
    activeSuggestionIndex = -1;

    if (value.length < 3) {
        hideSuggestions();
        return;
    }

    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(async () => {
        try {
            const response = await fetch(`https://api.weatherapi.com/v1/search.json?key=${API_KEY}&q=${encodeURIComponent(value)}`);
            if (response.ok) {
                currentSuggestions = await response.json();
                renderSuggestions(currentSuggestions);
            }
        } catch (err) {
            console.error('Error al obtener sugerencias:', err);
        }
    }, 300);
}

// Renderizar sugerencias en la lista desplegable
function renderSuggestions(suggestions) {
    suggestionsList.innerHTML = '';

    if (suggestions.length === 0) {
        hideSuggestions();
        return;
    }

    suggestions.forEach((item, index) => {
        const div = document.createElement('div');
        div.className = 'suggestion-item';
        div.dataset.index = index;

        // Formato para mostrar: Ciudad, Región (si existe y no es igual a ciudad), País
        const regionText = (item.region && item.region !== item.name) ? `${item.region}, ` : '';

        div.innerHTML = `
            <span class="city">${item.name}</span>
            <span class="region-country">${regionText}${item.country}</span>
        `;

        div.addEventListener('click', () => {
            selectSuggestion(item);
        });

        suggestionsList.appendChild(div);
    });

    suggestionsList.classList.add('show');
}

// Ocultar sugerencias
function hideSuggestions() {
    suggestionsList.classList.remove('show');
    suggestionsList.innerHTML = '';
    currentSuggestions = [];
    activeSuggestionIndex = -1;
}

// Seleccionar una sugerencia
function selectSuggestion(item) {
    searchInput.value = `${item.name}, ${item.country}`;
    hideSuggestions();
    getWeatherData(`${item.name},${item.country}`);
}

// Ejecutar búsqueda desde el botón o Input vacío
function performSearch() {
    const value = searchInput.value.trim();
    if (value) {
        getWeatherData(value);
        hideSuggestions();
    }
}

// Soporte de navegación por teclado para sugerencias (Arriba, Abajo, Enter, Escape)
function handleSearchKeydown(e) {
    const items = suggestionsList.querySelectorAll('.suggestion-item');
    if (!suggestionsList.classList.contains('show') || items.length === 0) {
        if (e.key === 'Enter') {
            performSearch();
        }
        return;
    }

    if (e.key === 'ArrowDown') {
        e.preventDefault();
        activeSuggestionIndex = (activeSuggestionIndex + 1) % items.length;
        updateActiveSuggestion(items);
    } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        activeSuggestionIndex = (activeSuggestionIndex - 1 + items.length) % items.length;
        updateActiveSuggestion(items);
    } else if (e.key === 'Enter') {
        e.preventDefault();
        if (activeSuggestionIndex >= 0 && activeSuggestionIndex < currentSuggestions.length) {
            selectSuggestion(currentSuggestions[activeSuggestionIndex]);
        } else {
            performSearch();
        }
    } else if (e.key === 'Escape') {
        hideSuggestions();
    }
}

// Actualizar visualmente la sugerencia activa seleccionada con teclado
function updateActiveSuggestion(items) {
    items.forEach((item, index) => {
        if (index === activeSuggestionIndex) {
            item.classList.add('active');
            item.scrollIntoView({ block: 'nearest' });
            // Efecto hover simulado
            item.style.backgroundColor = 'rgba(255, 255, 255, 0.12)';
        } else {
            item.classList.remove('active');
            item.style.backgroundColor = '';
        }
    });
}

// Mapeo de Códigos de Clima de WeatherAPI a Clases de CSS para Fondos Dinámicos
function getThemeClass(code, isDay) {
    const isDayTime = isDay === 1;

    // Códigos WeatherAPI
    // 1000: Despejado / Soleado
    if (code === 1000) {
        return isDayTime ? 'day-sunny' : 'night-clear';
    }

    // Nubes / Neblina (1003: Parcialmente nublado, 1006: Nublado, 1009: Cubierto, 1030: Neblina, 1135: Niebla)
    if ([1003, 1006, 1009, 1030, 1135, 1147].includes(code)) {
        return isDayTime ? 'day-cloudy' : 'night-cloudy';
    }

    // Lluvia / Tormentas / Nieve / Granizo
    return isDayTime ? 'day-rainy' : 'night-rainy';
}

// Formatear Fecha en Español
function formatLocalDate(epochTime, tzOffset) {
    // Usar la fecha local reportada por la API o calcular con timezone
    const date = new Date(epochTime * 1000);
    return date.toLocaleDateString('es-ES', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// Retornar descripción cualitativa del Índice UV en español
function getUvDescription(uv) {
    if (uv <= 2) return 'Bajo (Seguro)';
    if (uv <= 5) return 'Moderado (Protección)';
    if (uv <= 7) return 'Alto (Usar bloqueador)';
    if (uv <= 10) return 'Muy Alto (Evitar sol)';
    return 'Extremo (Peligro)';
}

// Renderizar todos los datos del clima en la UI
function renderWeather(data) {
    const current = data.current;
    const location = data.location;

    // 1. Cambiar fondo dinámico basado en las condiciones climáticas
    appBg.className = 'app-background ' + getThemeClass(current.condition.code, current.is_day);

    // 2. Clima Actual
    cityName.textContent = `${location.name}, ${location.country}`;
    currentDate.textContent = formatLocalDate(location.localtime_epoch, location.tz_id);
    tempNum.textContent = Math.round(current.temp_c);
    weatherIcon.src = `https:${current.condition.icon}`;
    weatherIcon.alt = current.condition.text;
    conditionText.textContent = current.condition.text;

    // 3. Grid de Detalles
    humidityVal.textContent = `${current.humidity}%`;
    humidityProgress.style.width = `${current.humidity}%`;

    windVal.textContent = `${current.wind_kph} km/h`;
    windDir.textContent = `Dirección: ${translateWindDirection(current.wind_dir)}`;

    feelsLikeVal.textContent = `${Math.round(current.feelslike_c)}°C`;

    uvVal.textContent = current.uv;
    uvDesc.textContent = getUvDescription(current.uv);

    // Nuevas métricas añadidas de current.json
    cloudVal.textContent = `${current.cloud}%`;
    cloudProgress.style.width = `${current.cloud}%`;

    precipVal.textContent = `${current.precip_mm} mm`;

    gustVal.textContent = `${current.gust_kph} km/h`;

    pressureVal.textContent = `${current.pressure_mb} hPa`;
    visibilityVal.textContent = `${current.vis_km} km`;

    // 4. Generar Recomendaciones Inteligentes basadas en los datos actuales
    generateRecommendations(current);

    // 5. Renderizar Pronóstico por Hora y Diario
    if (data.forecast && data.forecast.forecastday) {
        renderHourlyForecast(data.forecast.forecastday, location);
        renderDailyForecast(data.forecast.forecastday);
    }
}

// Generar recomendaciones dinámicas y contextuales basadas en el clima actual
function generateRecommendations(current) {
    recommendationsGrid.innerHTML = '';

    const recs = [];
    const temp = current.temp_c;
    const feels = current.feelslike_c;
    const uv = current.uv;
    const wind = current.wind_kph;
    const gust = current.gust_kph;
    const precip = current.precip_mm;
    const cloud = current.cloud;
    const condCode = current.condition.code;

    // 1. Recomendación por Temperatura / Sensación
    if (feels <= 12) {
        recs.push({
            icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:28px;height:28px;"><path d="M14 4v10.5a2.5 2.5 0 0 0 5 0V4a2.5 2.5 0 0 0-5 0zM4 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z"></path></svg>`,
            title: 'Vestimenta de Invierno',
            desc: 'Se siente bastante frío. Te sugerimos usar ropa de abrigo gruesa, bufanda e incluso guantes si vas a estar a la intemperie por mucho tiempo.'
        });
    } else if (feels >= 30) {
        recs.push({
            icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:28px;height:28px;"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>`,
            title: 'Hidratación y Ropa Fresca',
            desc: 'La sensación térmica es muy alta. Bebe abundante agua para mantenerte hidratado, evita el sol directo al mediodía y viste prendas ligeras y transpirables.'
        });
    } else {
        recs.push({
            icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:28px;height:28px;"><path d="M12 22V2M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path></svg>`,
            title: 'Ambiente Confortable',
            desc: 'La temperatura percibida es ideal para actividades al aire libre. Una indumentaria casual cómoda es perfecta para el día de hoy.'
        });
    }

    // 2. Recomendación por Índice UV
    if (uv >= 6) {
        recs.push({
            icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:28px;height:28px;"><circle cx="12" cy="12" r="10"></circle><path d="M12 8v4M12 16h.01"></path></svg>`,
            title: 'Bloqueador Solar Indispensable',
            desc: 'La intensidad de la radiación UV es dañina. Usa sombrero de ala ancha, gafas de sol con protección y aplícate protector solar (mínimo FPS 30).'
        });
    } else if (uv >= 3) {
        recs.push({
            icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:28px;height:28px;"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line></svg>`,
            title: 'Protección Solar Moderada',
            desc: 'El índice de radiación UV es moderado. Se recomienda el uso de protector solar si vas a estar expuesto al sol por períodos de más de 30 minutos.'
        });
    }

    // 3. Recomendación por Lluvia, Humedad o Clima Lluvioso
    const isRainyCondition = [1063, 1180, 1183, 1186, 1189, 1192, 1195, 1240, 1243, 1246, 1087, 1273, 1276].includes(condCode);
    if (precip > 0 || isRainyCondition) {
        recs.push({
            icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:28px;height:28px;"><path d="M20 16.58A5 5 0 0 0 18 7h-1.26A8 8 0 1 0 4 15.25"></path><path d="M16 13v8M8 13v8M12 15v8"></path></svg>`,
            title: 'Paraguas o Impermeable',
            desc: 'Hay reporte de precipitaciones activas en la zona. Asegúrate de llevar paraguas o impermeable y camina/conduce con extrema precaución.'
        });
    } else if (cloud >= 80) {
        recs.push({
            icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:28px;height:28px;"><path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"></path></svg>`,
            title: 'Actividades de Interior',
            desc: 'El cielo está predominantemente cubierto. Excelente momento para disfrutar de planes en interiores como visitar un museo, cine o leer.'
        });
    }

    // 4. Recomendación por Viento y Ráfagas
    if (wind > 20 || gust > 35) {
        recs.push({
            icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:28px;height:28px;"><path d="M9.59 4.59A2 2 0 1 1 11 8H2m10.59 11.41A2 2 0 1 0 14 16H2m15.73-8.27A2.5 2.5 0 1 1 19.5 12H2"></path></svg>`,
            title: 'Vientos Fuertes Detectados',
            desc: 'Las rachas de viento son notables. Asegura objetos sueltos en balcones o patios, y mantente alejado de estructuras inestables, carteles o ramas.'
        });
    }

    // Renderizar ítems
    recs.forEach(rec => {
        const itemDiv = document.createElement('div');
        itemDiv.className = 'rec-item glass-panel';
        itemDiv.innerHTML = `
            <div class="rec-icon-wrapper">${rec.icon}</div>
            <div class="rec-content">
                <h4 class="rec-title">${rec.title}</h4>
                <p class="rec-desc">${rec.desc}</p>
            </div>
        `;
        recommendationsGrid.appendChild(itemDiv);
    });
}

// Traducir dirección del viento al español
function translateWindDirection(dir) {
    const translation = {
        'N': 'Norte', 'NNE': 'Norte-Noreste', 'NE': 'Noreste', 'ENE': 'Este-Noreste',
        'E': 'Este', 'ESE': 'Este-Sureste', 'SE': 'Sureste', 'SSE': 'Sur-Sureste',
        'S': 'Sur', 'SSW': 'Sur-Suroeste', 'SW': 'Suroeste', 'WSW': 'Oeste-Suroeste',
        'W': 'Oeste', 'WNW': 'Oeste-Noroeste', 'NW': 'Noroeste', 'NNW': 'Norte-Noroeste'
    };
    return translation[dir] || dir;
}

// Renderizar pronóstico por horas (las próximas 24 horas)
function renderHourlyForecast(forecastday, location) {
    hourlyContainer.innerHTML = '';
    
    // Reunir todas las horas de los días del pronóstico
    const allHours = [];
    forecastday.forEach(day => {
        allHours.push(...day.hour);
    });

    const currentEpoch = location.localtime_epoch;
    // Hora actual redondeada hacia abajo (al inicio de la hora)
    const currentHourEpoch = currentEpoch - (currentEpoch % 3600);

    // Filtrar horas en el futuro o la hora actual
    const futureHours = allHours.filter(h => h.time_epoch >= currentHourEpoch);
    const next24Hours = futureHours.slice(0, 24);

    next24Hours.forEach((hourData, index) => {
        const card = document.createElement('div');
        card.className = 'hourly-card';

        // Etiqueta de la hora
        let hourText = '';
        if (index === 0) {
            hourText = 'Ahora';
        } else {
            // Extraer HH:MM de "YYYY-MM-DD HH:MM" para evitar desfases de zona horaria
            hourText = hourData.time.split(' ')[1];
        }

        const temp = Math.round(hourData.temp_c);
        const iconSrc = `https:${hourData.condition.icon}`;
        const conditionText = hourData.condition.text;
        const chanceOfRain = hourData.chance_of_rain;

        let rainHtml = '';
        if (chanceOfRain > 0) {
            rainHtml = `
                <span class="hourly-rain">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:12px;height:12px;margin-right:2px;">
                        <path d="M12 22a7 7 0 0 0 7-7c0-4.3-7-13-7-13S5 10.7 5 15a7 7 0 0 0 7 7z"></path>
                    </svg>
                    ${chanceOfRain}%
                </span>
            `;
        }

        card.innerHTML = `
            <span class="hour">${hourText}</span>
            <img src="${iconSrc}" class="hourly-icon" alt="${conditionText}" title="${conditionText}">
            <span class="hourly-temp">${temp}°C</span>
            ${rainHtml}
        `;

        hourlyContainer.appendChild(card);
    });
}

// Renderizar pronóstico diario (3 días: actual + siguientes 2)
function renderDailyForecast(forecastday) {
    dailyContainer.innerHTML = '';

    forecastday.forEach((dayData, index) => {
        const card = document.createElement('div');
        card.className = 'daily-card glass-panel';

        // Parsear "YYYY-MM-DD" localmente para evitar desfases de zona horaria por Epoch UTC
        const parts = dayData.date.split('-');
        const date = new Date(parts[0], parts[1] - 1, parts[2]);
        
        let dayName = '';
        if (index === 0) {
            dayName = 'Hoy';
        } else {
            const formatted = date.toLocaleDateString('es-ES', { weekday: 'long' });
            dayName = formatted.charAt(0).toUpperCase() + formatted.slice(1);
        }

        const dateText = date.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });

        const maxTemp = Math.round(dayData.day.maxtemp_c);
        const minTemp = Math.round(dayData.day.mintemp_c);
        const iconSrc = `https:${dayData.day.condition.icon}`;
        const conditionText = dayData.day.condition.text;

        card.innerHTML = `
            <div class="daily-day-info">
                <span class="daily-day-name">${dayName}</span>
                <span class="daily-date">${dateText}</span>
            </div>
            <div class="daily-condition-info">
                <img src="${iconSrc}" class="daily-icon" alt="${conditionText}" title="${conditionText}">
                <span class="daily-desc-text">${conditionText}</span>
            </div>
            <div class="daily-temps">
                <span class="max">${maxTemp}°C</span>
                <span class="min">${minTemp}°C</span>
            </div>
        `;

        dailyContainer.appendChild(card);
    });
}
