import * as THREE from "three";

/** A fresh scene per mount, sharing the app's Three.js runtime. */
export function mountShippingGlobe(root) {
    const canvas = root.querySelector('[data-events-globe-canvas]');
    const loading = root.querySelector('[data-events-globe-loading]');
    const labels = root.querySelector('[data-events-globe-labels]');
    const controller = new AbortController();
    let disposed = false;
    const listen = (target, type, handler) => target.addEventListener(type, handler, { signal: controller.signal });
    var radius = 100;
    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(38, 1, 0.1, 2000);
    var renderer = new THREE.WebGLRenderer({
        canvas: canvas,
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance'
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    var globe = new THREE.Group();
    var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var frameId = null;
    var lastRenderTime = 0;
    var lastWidth = 0;
    var lastHeight = 0;
    var lastPixelRatio = 0;
    var globeIsVisible = false;
    var globeIntersects = false;
    var dragging = false;
    var previousX = 0;
    var previousY = 0;
    var rotationSpeed = 0.00048;
    var velocity = rotationSpeed;
    var sparkleMaterial = null;
    var coastlineMaterial = null;
    var routeAgents = [];
    var routeCycleStarted = performance.now() - 7800;

    camera.position.set(0, 7, 320);
    scene.add(globe);

    function latLonToVector(lat, lon, sphereRadius) {
        var phi = (90 - lat) * Math.PI / 180;
        var theta = (lon + 180) * Math.PI / 180;
        return new THREE.Vector3(
            -sphereRadius * Math.sin(phi) * Math.cos(theta),
            sphereRadius * Math.cos(phi),
            sphereRadius * Math.sin(phi) * Math.sin(theta)
        );
    }

    function pointInRing(lon, lat, ring) {
        var inside = false;
        for (var index = 0, previous = ring.length - 1; index < ring.length; previous = index++) {
            var x = ring[index][0];
            var y = ring[index][1];
            var previousXValue = ring[previous][0];
            var previousYValue = ring[previous][1];
            if (((y > lat) !== (previousYValue > lat)) &&
                (lon < (previousXValue - x) * (lat - y) / (previousYValue - y) + x)) {
                inside = !inside;
            }
        }
        return inside;
    }

    function isLand(lon, lat, polygons) {
        return polygons.some(function (polygon) {
            if (!pointInRing(lon, lat, polygon[0])) return false;
            return !polygon.slice(1).some(function (hole) { return pointInRing(lon, lat, hole); });
        });
    }

    function continentFallback() {
        var rings = [
            [[-168,71],[-140,60],[-125,49],[-117,32],[-95,18],[-84,10],[-77,8],[-81,-4],[-70,-18],[-72,-33],[-68,-55],[-43,-23],[-35,-8],[-51,3],[-62,10],[-95,18],[-90,30],[-74,40],[-60,47],[-65,60],[-90,65],[-130,70],[-168,71]],
            [[-9,36],[2,51],[21,61],[40,70],[60,60],[78,42],[100,35],[122,40],[140,50],[170,60],[178,65],[140,72],[80,73],[40,68],[20,50],[27,38],[45,40],[73,8],[94,16],[120,5],[146,-16],[151,-33],[143,-39],[115,-32],[113,-10],[98,1],[73,8],[43,4],[33,-25],[20,-34],[18,-33],[13,-10],[-3,5],[-17,15],[-13,28],[-9,36]],
            [[48,-13],[50,-25],[45,-40],[35,-35],[30,-20],[35,-10],[43,-1],[48,-13]]
        ];
        return rings.map(function (ring) { return [ring]; });
    }

    function buildLandDots(polygons, landPositions, coastPositions, eventsDetail = false) {
        var points = [];
        var count = eventsDetail ? 36000 : 22000;
        var landDotRadius = radius;
        var phases = [];
        var goldenAngle = Math.PI * (3 - Math.sqrt(5));
        for (var index = 0; !landPositions && index < count; index++) {
            var y = 1 - index / (count - 1) * 2;
            var lat = Math.asin(y) * 180 / Math.PI;
            var lon = (goldenAngle * index * 180 / Math.PI) % 360;
            if (lon > 180) lon -= 360;
            if (isLand(lon, lat, polygons)) {
                points.push(latLonToVector(lat, lon, landDotRadius));
                phases.push(Math.random() * Math.PI * 2);
            }
        }

        var geometry = new THREE.BufferGeometry();
        if (landPositions) {
            geometry.setAttribute('position', new THREE.Float32BufferAttribute(landPositions, 3));
            for (var phaseIndex = 0; phaseIndex < landPositions.length / 3; phaseIndex++) {
                phases.push(Math.random() * Math.PI * 2);
            }
        } else {
            geometry.setFromPoints(points);
        }
        geometry.setAttribute('aPhase', new THREE.Float32BufferAttribute(phases, 1));
        var landDotFragment = 'varying float glow;void main(){float d=distance(gl_PointCoord,vec2(.5));if(d>.5)discard;float a=smoothstep(.5,.08,d)*(.5+glow*.5);vec3 whiteSparkle=mix(vec3(.58,.72,.92),vec3(1.0),glow);gl_FragColor=vec4(whiteSparkle,a);}';
        sparkleMaterial = new THREE.ShaderMaterial({
            uniforms: {
                time: { value: 0 },
                dotScale: { value: getLandDotScale() }
            },
            vertexShader: 'uniform float time;uniform float dotScale;attribute float aPhase;varying float glow;void main(){vec4 mvPosition=modelViewMatrix*vec4(position,1.0);glow=.58+.42*sin(time*2.1+aPhase);gl_PointSize=(1.45+glow*1.35)*dotScale*(300.0/-mvPosition.z);gl_Position=projectionMatrix*mvPosition;}',
            fragmentShader: landDotFragment,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });
        var landDots = new THREE.Points(geometry, sparkleMaterial);
        landDots.renderOrder = 2;
        globe.add(landDots);
        buildCoastlineDots(polygons, coastPositions, eventsDetail);
        if (loading) loading.hidden = true;
    }

    function buildCoastlineDots(polygons, coastPositions, eventsDetail = false) {
        var points = [];
        var phases = [];
        var sampleStep = eventsDetail ? 1.05 : 1.35;

        (polygons || []).forEach(function (polygon) {
            var coastline = polygon[0] || [];
            for (var index = 1; index < coastline.length; index++) {
                var start = coastline[index - 1];
                var end = coastline[index];
                var longitudeDelta = end[0] - start[0];
                if (longitudeDelta > 180) longitudeDelta -= 360;
                if (longitudeDelta < -180) longitudeDelta += 360;
                var latitudeDelta = end[1] - start[1];
                var steps = Math.max(1, Math.ceil(Math.max(Math.abs(longitudeDelta), Math.abs(latitudeDelta)) / sampleStep));

                for (var step = 0; step < steps; step++) {
                    var progress = step / steps;
                    var longitude = start[0] + longitudeDelta * progress;
                    if (longitude > 180) longitude -= 360;
                    if (longitude < -180) longitude += 360;
                    points.push(latLonToVector(
                        start[1] + latitudeDelta * progress,
                        longitude,
                        radius * 1.002
                    ));
                    phases.push(Math.random() * Math.PI * 2);
                }
            }
        });

        var geometry = new THREE.BufferGeometry();
        if (coastPositions) {
            geometry.setAttribute('position', new THREE.Float32BufferAttribute(coastPositions, 3));
            for (var phaseIndex = 0; phaseIndex < coastPositions.length / 3; phaseIndex++) {
                phases.push(Math.random() * Math.PI * 2);
            }
        } else {
            geometry.setFromPoints(points);
        }
        geometry.setAttribute('aPhase', new THREE.Float32BufferAttribute(phases, 1));
        var coastlineDotFragment = 'varying float glow;void main(){float d=distance(gl_PointCoord,vec2(.5));if(d>.5)discard;float a=smoothstep(.5,.16,d)*(.66+glow*.34);vec3 whiteSparkle=mix(vec3(.7,.82,.98),vec3(1.0),glow);gl_FragColor=vec4(whiteSparkle,a);}';
        coastlineMaterial = new THREE.ShaderMaterial({
            uniforms: {
                time: { value: 0 },
                dotScale: { value: getLandDotScale() }
            },
            vertexShader: 'uniform float time;uniform float dotScale;attribute float aPhase;varying float glow;void main(){vec4 mvPosition=modelViewMatrix*vec4(position,1.0);glow=.58+.42*sin(time*2.45+aPhase);gl_PointSize=(2.72+glow*.46)*dotScale*(300.0/-mvPosition.z);gl_Position=projectionMatrix*mvPosition;}',
            fragmentShader: coastlineDotFragment,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });
        var coastlineDots = new THREE.Points(geometry, coastlineMaterial);
        coastlineDots.renderOrder = 3;
        globe.add(coastlineDots);
    }

    function getLandDotScale() {
        if (window.innerWidth <= 767) return 1;
        if (window.innerWidth <= 1728) return 1.75;
        return 1;
    }

    globe.add(new THREE.Mesh(
        new THREE.SphereGeometry(radius * 0.985, 64, 64),
        new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: true })
    ));

    var shippingLocations = [
        { name: 'Dubai', lat: 25.2048, lon: 55.2708 },
        { name: 'London', lat: 51.5072, lon: -0.1276 },
        { name: 'Amsterdam', lat: 52.3676, lon: 4.9041 },
        { name: 'Brussels', lat: 50.8503, lon: 4.3517 },
        { name: 'Paris', lat: 48.8566, lon: 2.3522 },
        { name: 'Berlin', lat: 52.52, lon: 13.405 },
        { name: 'Warsaw', lat: 52.2297, lon: 21.0122 },
        { name: 'Madrid', lat: 40.4168, lon: -3.7038 },
        { name: 'Lisbon', lat: 38.7223, lon: -9.1393 },
        { name: 'Rome', lat: 41.9028, lon: 12.4964 },
        { name: 'Milan', lat: 45.4642, lon: 9.19 },
        { name: 'Athens', lat: 37.9838, lon: 23.7275 },
        { name: 'Istanbul', lat: 41.0082, lon: 28.9784 },
        { name: 'Cairo', lat: 30.0444, lon: 31.2357 },
        { name: 'Riyadh', lat: 24.7136, lon: 46.6753 },
        { name: 'Doha', lat: 25.2854, lon: 51.531 },
        { name: 'Casablanca', lat: 33.5731, lon: -7.5898 },
        { name: 'Lagos', lat: 6.5244, lon: 3.3792 },
        { name: 'Accra', lat: 5.6037, lon: -0.187 },
        { name: 'Nairobi', lat: -1.2921, lon: 36.8219 },
        { name: 'Johannesburg', lat: -26.2041, lon: 28.0473 },
        { name: 'Cape Town', lat: -33.9249, lon: 18.4241 },
        { name: 'Buenos Aires', lat: -34.6037, lon: -58.3816 },
        { name: 'Santiago', lat: -33.4489, lon: -70.6693 },
        { name: 'São Paulo', lat: -23.5505, lon: -46.6333 },
        { name: 'Bogotá', lat: 4.711, lon: -74.0721 },
        { name: 'Mexico City', lat: 19.4326, lon: -99.1332 },
        { name: 'Los Angeles', lat: 34.0522, lon: -118.2437 },
        { name: 'Vancouver', lat: 49.2827, lon: -123.1207 },
        { name: 'Toronto', lat: 43.6532, lon: -79.3832 },
        { name: 'Chicago', lat: 41.8781, lon: -87.6298 },
        { name: 'New York', lat: 40.7128, lon: -74.006 },
        { name: 'Miami', lat: 25.7617, lon: -80.1918 },
        { name: 'Mumbai', lat: 19.076, lon: 72.8777 },
        { name: 'Delhi', lat: 28.6139, lon: 77.209 },
        { name: 'Bangkok', lat: 13.7563, lon: 100.5018 },
        { name: 'Singapore', lat: 1.3521, lon: 103.8198 },
        { name: 'Kuala Lumpur', lat: 3.139, lon: 101.6869 },
        { name: 'Jakarta', lat: -6.2088, lon: 106.8456 },
        { name: 'Manila', lat: 14.5995, lon: 120.9842 },
        { name: 'Hong Kong', lat: 22.3193, lon: 114.1694 },
        { name: 'Shenzhen', lat: 22.5431, lon: 114.0579 },
        { name: 'Taipei', lat: 25.033, lon: 121.5654 },
        { name: 'Seoul', lat: 37.5665, lon: 126.978 },
        { name: 'Tokyo', lat: 35.6762, lon: 139.6503 },
        { name: 'Sydney', lat: -33.8688, lon: 151.2093 },
        { name: 'Auckland', lat: -36.8509, lon: 174.7645 }
    ];
    var locations = shippingLocations;
    var markerItems = [];

    function addMarker(location) {
        var markerRadius = 1;
        var markerColor = 0xd94a16;
        var marker = new THREE.Mesh(
            new THREE.SphereGeometry(markerRadius, 12, 12),
            new THREE.MeshBasicMaterial({ color: markerColor, depthTest: true, depthWrite: false })
        );
        marker.position.copy(latLonToVector(location.lat, location.lon, radius * 1.012));
        marker.renderOrder = 5;
        globe.add(marker);

        var label = document.createElement('span');
        label.className = 'events-globe-label';
        label.textContent = location.name;
        if (labels) labels.appendChild(label);
        markerItems.push({ marker: marker, label: label, location: location, world: new THREE.Vector3() });
    }

    locations.forEach(addMarker);

    function routeMaterial(color, opacity) {
        return new THREE.ShaderMaterial({
            uniforms: {
                head: { value: 0 },
                tail: { value: 0 },
                opacity: { value: opacity },
                routeColor: { value: new THREE.Color(color) },
                headColor: { value: new THREE.Color(0xffc58a) }
            },
            vertexShader: 'varying float routePosition;void main(){routePosition=uv.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
            fragmentShader: `
                uniform float head;
                uniform float tail;
                uniform float opacity;
                uniform vec3 routeColor;
                uniform vec3 headColor;
                varying float routePosition;
                void main() {
                    if (routePosition > head || routePosition < tail) discard;
                    float progress = clamp((routePosition - tail) / max(head - tail, .0001), 0.0, 1.0);
                    float trailFade = pow(smoothstep(0.0, 1.0, progress), 1.4);
                    float tipFade = 1.0 - smoothstep(.94, 1.0, progress);
                    vec3 color = mix(routeColor, headColor, smoothstep(.25, 1.0, progress));
                    gl_FragColor = vec4(color, opacity * trailFade * tipFade);
                }
            `,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            side: THREE.DoubleSide
        });
    }

    function buildAgentLeg(agent, legNumber) {
        if (agent.core) {
            globe.remove(agent.core);
            globe.remove(agent.glow);
            globe.remove(agent.ripple);
            agent.core.geometry.dispose();
            agent.glow.geometry.dispose();
            agent.ripple.geometry.dispose();
            agent.coreMaterial.dispose();
            agent.glowMaterial.dispose();
            agent.rippleMaterial.dispose();
        }

        var sourceIndex = (agent.originIndex + legNumber) % locations.length;
        var location = locations[sourceIndex];
        var next = locations[(sourceIndex + 1) % locations.length];
        var start = latLonToVector(location.lat, location.lon, radius * 1.014);
        var end = latLonToVector(next.lat, next.lon, radius * 1.014);
        var midpoint = start.clone().add(end).multiplyScalar(0.5).normalize()
            .multiplyScalar(radius + start.distanceTo(end) * 0.34);
        var curve = new THREE.QuadraticBezierCurve3(start, midpoint, end);
        var glowMaterial = routeMaterial(0xff351c, 0.16);
        var coreMaterial = routeMaterial(0xe9461b, 0.94);
        var glowRadius = 0.56;
        var coreRadius = 0.26;
        var glow = new THREE.Mesh(new THREE.TubeGeometry(curve, 80, glowRadius, 6, false), glowMaterial);
        var core = new THREE.Mesh(new THREE.TubeGeometry(curve, 80, coreRadius, 6, false), coreMaterial);
        var rippleMaterial = new THREE.MeshBasicMaterial({
            color: 0xff2418,
            transparent: true,
            opacity: 0,
            depthWrite: false,
            side: THREE.DoubleSide
        });
        var ripple = new THREE.Mesh(new THREE.RingGeometry(1.58, 1.7, 48), rippleMaterial);
        ripple.position.copy(end.clone().normalize().multiplyScalar(radius * 1.018));
        ripple.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), end.clone().normalize());
        ripple.visible = false;
        glow.renderOrder = 3;
        core.renderOrder = 4;
        ripple.renderOrder = 6;
        globe.add(glow);
        globe.add(core);
        globe.add(ripple);
        agent.core = core;
        agent.glow = glow;
        agent.coreMaterial = coreMaterial;
        agent.glowMaterial = glowMaterial;
        agent.ripple = ripple;
        agent.rippleMaterial = rippleMaterial;
        agent.legNumber = legNumber;
    }

    const routeAgentCount = Math.min(window.innerWidth <= 767 ? 18 : 28, locations.length);
    for (let index = 0; index < routeAgentCount; index++) {
        const agent = {
            originIndex: Math.floor(index * locations.length / routeAgentCount),
            legNumber: -1,
            startDelay: (index * 2377) % 7200,
        };
        buildAgentLeg(agent, 0);
        routeAgents.push(agent);
    }

    async function loadLand() {
        try {
            const detail = window.innerWidth <= 767 ? 'events' : 'shipping';
            const response = await fetch(`/data/${detail}-globe-points-v1.bin`, { signal: controller.signal });
            if (!response.ok) throw new Error('Globe points unavailable');
            const buffer = await response.arrayBuffer();
            if (disposed) return;
            const header = new DataView(buffer);
            const landCount = header.getUint32(4, true);
            const coastCount = header.getUint32(8, true);
            if (header.getUint32(0, true) !== 0x31424c47 || !landCount || !coastCount ||
                buffer.byteLength !== 12 + (landCount + coastCount) * 12) throw new Error('Invalid globe points');
            buildLandDots(null, new Float32Array(buffer, 12, landCount * 3),
                new Float32Array(buffer, 12 + landCount * 12, coastCount * 3));
        } catch {
            if (disposed) return;
            // Small local fallback; avoid external requests and polygon processing.
            buildLandDots(continentFallback());
        }
    }

    function resize() {
        var width = root.clientWidth;
        var height = root.clientHeight;
        if (!width || !height) return;
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        var maxPixelRatioForArea = Math.sqrt(8000000 / (width * height));
        var pixelRatio = Math.max(1, Math.min(
            window.devicePixelRatio || 1,
            window.matchMedia('(pointer: coarse), (max-width: 767px)').matches ? 1.5 : 2,
            maxPixelRatioForArea
        ));
        if (width === lastWidth && height === lastHeight && pixelRatio === lastPixelRatio) return;
        lastWidth = width;
        lastHeight = height;
        lastPixelRatio = pixelRatio;
        renderer.setPixelRatio(pixelRatio);
        renderer.setSize(width, height, false);
        camera.position.y = 7;
        camera.position.z = window.innerWidth <= 767 ? 355 : 360;
        var globeSize = height * radius / (camera.position.z * Math.tan(camera.fov * Math.PI / 360));
        root.style.setProperty('--events-globe-size', globeSize + 'px');
        if (sparkleMaterial) sparkleMaterial.uniforms.dotScale.value = getLandDotScale();
        if (coastlineMaterial) coastlineMaterial.uniforms.dotScale.value = getLandDotScale();
        if (globeIsVisible) renderer.render(scene, camera);
    }

    listen(canvas, 'pointerdown', function (event) {
        dragging = true;
        previousX = event.clientX;
        previousY = event.clientY;
        canvas.classList.add('is-dragging');
        canvas.setPointerCapture(event.pointerId);
    });
    listen(canvas, 'pointermove', function (event) {
        if (!dragging) return;
        var deltaX = event.clientX - previousX;
        var deltaY = event.clientY - previousY;
        previousX = event.clientX;
        previousY = event.clientY;
        globe.rotation.y += deltaX * 0.005;
        globe.rotation.x += deltaY * 0.004;
        velocity = deltaX * 0.00045;
    });
    function resumeRotation() {
        dragging = false;
        velocity = rotationSpeed;
        canvas.classList.remove('is-dragging');
    }

    listen(canvas, 'pointerup', resumeRotation);
    listen(canvas, 'pointercancel', resumeRotation);
    listen(canvas, 'lostpointercapture', resumeRotation);

    function render() {
        if (disposed || !globeIsVisible || document.hidden) { frameId = null; return; }
        frameId = null;
        var now = performance.now();
        var mobile = window.innerWidth <= 767;
        if (mobile && now - lastRenderTime < 1000 / 30 - 1) {
            if (globeIsVisible && !document.hidden) frameId = window.requestAnimationFrame(render);
            return;
        }
        var frameStep = lastRenderTime ? Math.min(3, (now - lastRenderTime) / (1000 / 60)) : 1;
        lastRenderTime = now;
        if (!dragging && !reducedMotion) {
            globe.rotation.y += velocity * frameStep;
            velocity += (rotationSpeed - velocity) * (1 - Math.pow(0.985, frameStep));
        }
        if (sparkleMaterial) sparkleMaterial.uniforms.time.value = reducedMotion ? 0 : now * 0.001;
        if (coastlineMaterial) coastlineMaterial.uniforms.time.value = reducedMotion ? 0 : now * 0.001;

        var travelDuration = 5600;
        var fadeDuration = 2400;
        var legDuration = travelDuration + fadeDuration;
        routeAgents.forEach(function (agent) {
            var elapsed = reducedMotion ? travelDuration : now - routeCycleStarted - agent.startDelay;
            var visible = elapsed >= 0;
            var legNumber = visible ? Math.floor(elapsed / legDuration) : 0;
            if (legNumber !== agent.legNumber) buildAgentLeg(agent, legNumber);
            var phase = visible ? elapsed % legDuration : 0;
            var travelProgress = Math.min(1, phase / travelDuration);
            var head = travelProgress * travelProgress * (3 - 2 * travelProgress);
            var fadeProgress = phase <= travelDuration ? 0 : (phase - travelDuration) / fadeDuration;
            var tail = phase <= travelDuration ? Math.max(0, head - .72) : .28 + fadeProgress * .72;
            agent.core.visible = visible;
            agent.glow.visible = visible;
            agent.coreMaterial.uniforms.head.value = head;
            agent.glowMaterial.uniforms.head.value = head;
            agent.coreMaterial.uniforms.tail.value = tail;
            agent.glowMaterial.uniforms.tail.value = tail;

            var rippleDuration = 1250;
            var rippleProgress = (phase - travelDuration) / rippleDuration;
            var rippleVisible = visible && phase >= travelDuration && rippleProgress <= 1;
            agent.ripple.visible = rippleVisible;
            if (rippleVisible) {
                var rippleEase = 1 - Math.pow(1 - rippleProgress, 2);
                var rippleScale = 0.35 + rippleEase * 1.55;
                agent.ripple.scale.set(rippleScale, rippleScale, rippleScale);
                agent.rippleMaterial.opacity = (1 - rippleProgress) * 0.78;
            }
        });
        globe.updateMatrixWorld(true);
        var cameraDirection = camera.position.clone().normalize();
        var visibleLabelPositions = [];
        var rootBounds = mobile ? root.getBoundingClientRect() : null;
        markerItems.forEach(function (item) {
            item.marker.getWorldPosition(item.world);
            var projected = item.world.clone().project(camera);
            var isFrontFacing = item.world.clone().normalize().dot(cameraDirection) > 0.06;
            var isOnScreen = Math.abs(projected.x) <= 1 && Math.abs(projected.y) <= 1;
            var screenX = (projected.x + 1) * 0.5 * root.clientWidth;
            var screenY = (1 - projected.y) * 0.5 * root.clientHeight;
            var overlaps = visibleLabelPositions.some(function (position) {
                return Math.abs(position.x - screenX) < 72 && Math.abs(position.y - screenY) < 25;
            });
            var showLabel = isFrontFacing && isOnScreen && !overlaps;
            if (mobile) {
                var halfLabel = item.label.offsetWidth / 2;
                var labelX = Math.max(8 + halfLabel - rootBounds.left,
                    Math.min(window.innerWidth - 8 - halfLabel - rootBounds.left, screenX));
                var labelY = Math.max(item.label.offsetHeight + 15, screenY);
                item.label.style.left = '0';
                item.label.style.top = '0';
                item.label.style.transform = `translate3d(${labelX}px,${labelY}px,0) translate(-50%,calc(-100% - 7px))`;
            } else {
                item.label.style.left = ((projected.x + 1) * 50) + '%';
                item.label.style.top = ((1 - projected.y) * 50) + '%';
                item.label.style.removeProperty('transform');
            }
            item.label.classList.toggle('is-visible', showLabel);
            if (showLabel) visibleLabelPositions.push({ x: screenX, y: screenY });
        });
        renderer.render(scene, camera);
        if (globeIsVisible && !document.hidden) {
            frameId = window.requestAnimationFrame(render);
        }
    }

    function resumeRendering() {
        if (disposed) return;
        if (!frameId && globeIsVisible && !document.hidden) {
            lastRenderTime = 0;
            frameId = window.requestAnimationFrame(render);
        }
    }

    function updateVisibility() {
        var stage = root.closest('.stage');
        var globeLayer = root.closest('.b-globe');
        var surface = root.closest('.b-surface');
        globeIsVisible = globeIntersects && getComputedStyle(root).visibility !== 'hidden'
            && (!stage || getComputedStyle(stage).visibility !== 'hidden')
            && (!globeLayer || Number(getComputedStyle(globeLayer).opacity) > 0.01)
            && (!surface || Number(getComputedStyle(surface).opacity) > 0.01);
        if (globeIsVisible) resumeRendering();
        else if (frameId) { window.cancelAnimationFrame(frameId); frameId = null; }
    }
    // A fixed film stage can intersect the viewport while GSAP has hidden it.
    var visibilityObserver = new MutationObserver(updateVisibility);
    [root.closest('.stage'), root.closest('.b-globe'), root.closest('.b-surface')].filter(Boolean)
        .forEach(element => visibilityObserver.observe(element, { attributes: true, attributeFilter: ['style'] }));

    var shippingInitialRotation = 2.15;
    globe.rotation.set(-0.12, shippingInitialRotation, 0);
    resize();
    loadLand();
    if ('IntersectionObserver' in window) {
        var renderObserver = new IntersectionObserver(function (entries) {
            globeIntersects = entries.some(function (entry) { return entry.isIntersecting; });
            updateVisibility();
        }, { threshold: 0.01 });
        renderObserver.observe(root);
    }
    listen(document, 'visibilitychange', function () {
        if (document.hidden && frameId) { window.cancelAnimationFrame(frameId); frameId = null; }
        else resumeRendering();
    });
    if ('IntersectionObserver' in window) {
        var shippingEntryObserver = new IntersectionObserver(function (entries) {
            if (!entries.some(function (entry) { return entry.isIntersecting; })) return;
            globe.rotation.set(-0.12, shippingInitialRotation, 0);
            velocity = rotationSpeed;
            shippingEntryObserver.disconnect();
        }, { threshold: 0.08 });
        shippingEntryObserver.observe(root);
    }
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(root);
    return () => {
        disposed = true;
        controller.abort();
        visibilityObserver.disconnect();
        if (frameId) window.cancelAnimationFrame(frameId);
        renderObserver?.disconnect();
        shippingEntryObserver?.disconnect();
        resizeObserver.disconnect();
        scene.traverse(object => {
            object.geometry?.dispose();
            if (object.material) {
                const materials = Array.isArray(object.material) ? object.material : [object.material];
                materials.forEach(material => material.dispose());
            }
        });
        renderer.dispose();
        labels.replaceChildren();
    };
}
