/* ==========================================================================
   TLAN REFORMAS BARCELONA — SYSTEM BEHAVIOR & INMERSIVE 3D INTERACTIVITY
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {

    // Preferencia global de movimiento reducido (accesibilidad)
    const reduceMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let prefersReducedMotion = reduceMotionQuery.matches;

    /* ==========================================================================
       1. NAV TOGGLE (MENÚ MOVIL CORTINA)
       ========================================================================== */
    const navToggle = document.getElementById('nav-toggle');
    const navMenu = document.getElementById('nav-menu');
    const navLinks = document.querySelectorAll('.nav-link');

    if (navToggle && navMenu) {
        const bars = navToggle.querySelectorAll('.bar');

        const setMenu = (open) => {
            navToggle.classList.toggle('active', open);
            navMenu.classList.toggle('open', open);
            document.body.classList.toggle('nav-open', open);
            navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
            navToggle.setAttribute('aria-label', open ? 'Cerrar menú de navegación' : 'Abrir menú de navegación');

            if (open) {
                bars[0].style.transform = 'translateY(6px) rotate(45deg)';
                bars[1].style.opacity = '0';
                bars[2].style.transform = 'translateY(-6px) rotate(-45deg)';
            } else {
                bars[0].style.transform = 'none';
                bars[1].style.opacity = '1';
                bars[2].style.transform = 'none';
            }
        };

        navToggle.addEventListener('click', () => {
            setMenu(!navMenu.classList.contains('open'));
        });

        // Cerrar menú al hacer clic en un enlace
        navLinks.forEach(link => {
            link.addEventListener('click', () => setMenu(false));
        });

        // Cerrar con tecla Escape
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && navMenu.classList.contains('open')) {
                setMenu(false);
                navToggle.focus();
            }
        });

        // Cerrar al redimensionar a escritorio (evita estados inconsistentes)
        window.addEventListener('resize', () => {
            if (window.innerWidth > 767 && navMenu.classList.contains('open')) {
                setMenu(false);
            }
        });
    }

    /* ==========================================================================
       2. SCROLL HEADER DETECTOR & ACTIVE LINK HIGHLIGHTER (rAF throttle)
       ========================================================================== */
    const header = document.getElementById('header');
    const scrollProgress = document.getElementById('scroll-progress');

    // Cacheamos las secciones con id una sola vez (recalculando offsets bajo demanda)
    const sections = Array.from(document.querySelectorAll('section[id]'));
    let scrollTicking = false;

    const onScroll = () => {
        const scrollY = window.scrollY;

        // Header compacto al desplazar
        if (header) header.classList.toggle('scrolled', scrollY > 50);

        // Barra de progreso de lectura
        if (scrollProgress) {
            const docHeight = document.documentElement.scrollHeight - window.innerHeight;
            const pct = docHeight > 0 ? (scrollY / docHeight) * 100 : 0;
            scrollProgress.style.width = pct + '%';
        }

        // Resaltado de sección activa en el menú
        let currentSectionId = '';
        const scrollPosition = scrollY + 160;
        for (const section of sections) {
            const sectionTop = section.offsetTop;
            if (scrollPosition >= sectionTop && scrollPosition < sectionTop + section.offsetHeight) {
                currentSectionId = section.id;
            }
        }
        navLinks.forEach(link => {
            link.classList.toggle('active', link.getAttribute('href') === `#${currentSectionId}`);
        });

        scrollTicking = false;
    };

    window.addEventListener('scroll', () => {
        if (!scrollTicking) {
            window.requestAnimationFrame(onScroll);
            scrollTicking = true;
        }
    }, { passive: true });

    onScroll();

    /* ==========================================================================
       3. INTERACTIVE 3D POINT-CLOUD RESIDENCY SCANNER (HERO CANVAS)
       ========================================================================== */
    const canvas = document.getElementById('hero-pointcloud');
    if (canvas) {
        const ctx = canvas.getContext('2d');
        let width = canvas.width = canvas.offsetWidth;
        let height = canvas.height = canvas.offsetHeight;

        window.addEventListener('resize', () => {
            width = canvas.width = canvas.offsetWidth;
            height = canvas.height = canvas.offsetHeight;
        });

        const particles = [];
        const particleCount = 140;
        for (let i = 0; i < particleCount; i++) {
            particles.push({
                x3d: (Math.random() - 0.5) * 450,
                y3d: (Math.random() - 0.5) * 200,
                z3d: (Math.random() - 0.5) * 450,
                baseSize: Math.random() * 1.5 + 0.8,
                color: Math.random() > 0.45 ? '#2FB7A3' : '#8A999C'
            });
        }

        const connections = [];
        for (let i = 0; i < 40; i++) {
            connections.push({
                p1: Math.floor(Math.random() * particleCount),
                p2: Math.floor(Math.random() * particleCount),
                opacity: Math.random() * 0.12 + 0.03
            });
        }

        let angleY = 0.001, angleX = 0.0005;
        let targetRotY = 0, targetRotX = 0;
        let currentRotY = 0, currentRotX = 0;

        window.addEventListener('mousemove', (e) => {
            targetRotY = ((e.clientX / window.innerWidth) - 0.5) * 0.6;
            targetRotX = ((e.clientY / window.innerHeight) - 0.5) * 0.4;
        });

        const renderPointCloud = () => {
            ctx.clearRect(0, 0, width, height);
            currentRotY += (targetRotY - currentRotY) * 0.05;
            currentRotX += (targetRotX - currentRotX) * 0.05;

            const cosY = Math.cos(angleY + currentRotY);
            const sinY = Math.sin(angleY + currentRotY);
            const cosX = Math.cos(angleX + currentRotX);
            const sinX = Math.sin(angleX + currentRotX);
            const projectedPoints = [];

            particles.forEach(p => {
                let x1 = p.x3d * cosY - p.z3d * sinY;
                let z1 = p.z3d * cosY + p.x3d * sinY;
                let y2 = p.y3d * cosX - z1 * sinX;
                let z2 = z1 * cosX + p.y3d * sinX;
                const focalLength = 550;
                const perspective = focalLength / (focalLength + z2);
                const screenX = width / 2 + x1 * perspective;
                const screenY = height / 2.2 + y2 * perspective;
                projectedPoints.push({ x: screenX, y: screenY, size: p.baseSize * perspective, color: p.color, visible: z2 > -focalLength });
                if (z2 > -focalLength && screenX > 0 && screenX < width && screenY > 0 && screenY < height) {
                    ctx.beginPath();
                    ctx.arc(screenX, screenY, p.baseSize * perspective, 0, Math.PI * 2);
                    ctx.fillStyle = p.color;
                    ctx.shadowBlur = p.color === '#2FB7A3' ? 4 : 0;
                    ctx.shadowColor = '#2FB7A3';
                    ctx.fill();
                    ctx.shadowBlur = 0;
                }
            });

            connections.forEach(c => {
                const pt1 = projectedPoints[c.p1], pt2 = projectedPoints[c.p2];
                if (pt1.visible && pt2.visible) {
                    const dist = Math.hypot(pt1.x - pt2.x, pt1.y - pt2.y);
                    if (dist < 180) {
                        ctx.beginPath();
                        ctx.moveTo(pt1.x, pt1.y);
                        ctx.lineTo(pt2.x, pt2.y);
                        ctx.strokeStyle = `rgba(47, 183, 163, ${c.opacity * (1 - dist/180)})`;
                        ctx.lineWidth = 0.5;
                        ctx.stroke();
                    }
                }
            });

            angleY += 0.0006;
            angleX += 0.0001;

            if (animateCloud) {
                pointCloudRAF = requestAnimationFrame(renderPointCloud);
            }
        };

        let pointCloudRAF = null;
        let heroVisible = true;
        let animateCloud = false;

        const startPointCloud = () => {
            if (!animateCloud && heroVisible && !prefersReducedMotion) {
                animateCloud = true;
                pointCloudRAF = requestAnimationFrame(renderPointCloud);
            }
        };
        const stopPointCloud = () => {
            animateCloud = false;
            if (pointCloudRAF) { cancelAnimationFrame(pointCloudRAF); pointCloudRAF = null; }
        };

        if (prefersReducedMotion) {
            renderPointCloud();
        } else {
            startPointCloud();
            if ('IntersectionObserver' in window) {
                const heroObserver = new IntersectionObserver((entries) => {
                    heroVisible = entries[0].isIntersecting;
                    if (heroVisible) { startPointCloud(); } else { stopPointCloud(); }
                }, { threshold: 0 });
                heroObserver.observe(canvas);
            }
        }
    }

    /* ==========================================================================
       4. FAQ ACCORDION COLLAPSE SYSTEM
       ========================================================================== */
    const faqTriggers = document.querySelectorAll('.faq-trigger');
    faqTriggers.forEach(trigger => {
        trigger.addEventListener('click', () => {
            const faqItem = trigger.parentElement;
            const content = faqItem.querySelector('.faq-content');
            const isActive = faqItem.classList.contains('active');
            document.querySelectorAll('.faq-item').forEach(item => {
                item.classList.remove('active');
                item.querySelector('.faq-trigger').setAttribute('aria-expanded', 'false');
                item.querySelector('.faq-content').setAttribute('aria-hidden', 'true');
                item.querySelector('.faq-content').style.maxHeight = '0';
            });
            if (!isActive) {
                faqItem.classList.add('active');
                trigger.setAttribute('aria-expanded', 'true');
                content.setAttribute('aria-hidden', 'false');
                content.style.maxHeight = content.scrollHeight + 'px';
            }
        });
    });

    /* ==========================================================================
       5. REVEAL SECTIONS ON SCROLL (INTERSECTION OBSERVER)
       ========================================================================== */
    const revealElements = document.querySelectorAll(
        '.feature-card, .problem-item, .service-card-premium, .timeline-step, .portfolio-card, .faq-item, .contact-form-card'
    );
    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
        revealElements.forEach(el => { el.style.opacity = '1'; el.style.transform = 'none'; });
    } else {
        revealElements.forEach(el => {
            el.style.opacity = '0';
            el.style.transform = 'translateY(30px)';
            el.style.transition = 'opacity 0.8s cubic-bezier(0.25, 0.8, 0.25, 1), transform 0.8s cubic-bezier(0.25, 0.8, 0.25, 1)';
        });
        const revealObserver = new IntersectionObserver((entries, observer) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.style.opacity = '1';
                    entry.target.style.transform = 'translateY(0)';
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
        revealElements.forEach(el => revealObserver.observe(el));
    }

    /* ==========================================================================
       6. FORMULARIO CONVERSACIONAL INTEGRADO A WHATSAPP
       ========================================================================== */
    const contactForm = document.getElementById('whatsapp-conversational-form');
    const formFeedback = document.getElementById('form-feedback');
    if (contactForm) {
        const showFeedback = (msg, type) => {
            if (!formFeedback) return;
            formFeedback.textContent = msg;
            formFeedback.className = `form-feedback show ${type}`;
        };
        contactForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const nameEl     = document.getElementById('form-name');
            const phoneEl    = document.getElementById('form-phone');
            const serviceEl  = document.getElementById('form-service');
            const locationEl = document.getElementById('form-location');
            const messageEl  = document.getElementById('form-message');
            const fields = [nameEl, phoneEl, serviceEl, locationEl, messageEl];
            let firstInvalid = null;
            fields.forEach(el => {
                const empty = !el.value.trim();
                el.classList.toggle('invalid', empty);
                if (empty && !firstInvalid) firstInvalid = el;
            });
            if (firstInvalid) {
                showFeedback('Por favor, rellene todos los campos para continuar.', 'error');
                firstInvalid.focus();
                return;
            }
            const phoneDigits = phoneEl.value.replace(/\D/g, '');
            if (phoneDigits.length < 9) {
                phoneEl.classList.add('invalid');
                showFeedback('Introduzca un teléfono de contacto válido (mínimo 9 dígitos).', 'error');
                phoneEl.focus();
                return;
            }
            const fullText = `Hola TLAN,\n\nsoy ${nameEl.value.trim()}. Quisiera solicitar información para una reforma tipo *${serviceEl.value}* en la zona de *${locationEl.value.trim()}*.\n\nMi idea del proyecto consiste en: "${messageEl.value.trim()}"\n\nMis datos de contacto son: Teléfono ${phoneEl.value.trim()}.\n\nQuedo a la espera de poder agendar una cita previa. ¡Gracias!`;
            window.open(`https://wa.me/34611856168?text=${encodeURIComponent(fullText)}`, '_blank', 'noopener,noreferrer');
            showFeedback('¡Perfecto! Abriendo WhatsApp con su solicitud preparada…', 'success');
            const submitBtn = contactForm.querySelector('button[type="submit"]');
            const originalText = submitBtn.textContent;
            submitBtn.textContent = '¡Redirigiendo a WhatsApp!';
            submitBtn.style.backgroundColor = '#ffffff';
            submitBtn.style.color = '#031E26';
            setTimeout(() => {
                submitBtn.textContent = originalText;
                submitBtn.style.backgroundColor = '';
                submitBtn.style.color = '';
                contactForm.reset();
                if (formFeedback) formFeedback.className = 'form-feedback';
            }, 3000);
        });
        contactForm.querySelectorAll('.form-input').forEach(el => {
            el.addEventListener('input', () => el.classList.remove('invalid'));
        });
    }

    /* ==========================================================================
       7. HERO STATS CARD — Conteo animado + parallax sutil
       ========================================================================== */
    const heroCard = document.getElementById('hero-interactive-card');

    // Counter animation para los números de la stats card
    const statNumbers = document.querySelectorAll('.stat-number[data-target]');
    if (statNumbers.length > 0) {
        const animateCounter = (el) => {
            const target  = parseInt(el.getAttribute('data-target'), 10);
            const prefix  = el.getAttribute('data-prefix')  || '';
            const suffix  = el.getAttribute('data-suffix')  || '';
            const duration = prefersReducedMotion ? 0 : 1600;
            const steps   = prefersReducedMotion ? 1 : 60;
            let current   = 0;
            const inc     = target / steps;
            const step    = duration / steps;

            const tick = () => {
                current = Math.min(current + inc, target);
                const display = target >= 1000
                    ? current.toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
                    : Math.round(current);
                el.textContent = prefix + display + suffix;
                if (current < target) setTimeout(tick, step);
            };
            tick();
        };

        if ('IntersectionObserver' in window) {
            const counterObserver = new IntersectionObserver((entries, obs) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        animateCounter(entry.target);
                        obs.unobserve(entry.target);
                    }
                });
            }, { threshold: 0.5 });
            statNumbers.forEach(el => counterObserver.observe(el));
        } else {
            statNumbers.forEach(el => animateCounter(el));
        }
    }

    // Parallax 3D sutil de la card con el ratón (solo en desktop con ratón preciso)
    if (heroCard && !prefersReducedMotion && window.matchMedia('(pointer: fine)').matches) {
        let parallaxX = 0, parallaxY = 0, parallaxTicking = false;
        const applyParallax = () => {
            heroCard.style.transform = `perspective(1200px) rotateX(${parallaxY * -6}deg) rotateY(${parallaxX * 6}deg) translateY(${parallaxY * -8}px)`;
            parallaxTicking = false;
        };
        window.addEventListener('mousemove', (e) => {
            parallaxX = (e.clientX / window.innerWidth) - 0.5;
            parallaxY = (e.clientY / window.innerHeight) - 0.5;
            if (!parallaxTicking) {
                window.requestAnimationFrame(applyParallax);
                parallaxTicking = true;
            }
        });
        // Reset suave al salir
        window.addEventListener('mouseleave', () => {
            heroCard.style.transform = 'perspective(1200px) rotateX(0deg) rotateY(0deg) translateY(0px)';
        });
    }

    /* ==========================================================================
       9. TALLER DE MATERIALES / MOODBOARD INTERACTIVO
       ========================================================================== */
    const materialOpts = document.querySelectorAll('.material-opt');
    const vignetteWall = document.getElementById('vignette-wall');
    const vignetteCounter = document.getElementById('vignette-counter');
    const vignetteFloor = document.getElementById('vignette-floor');
    const specTitle = document.getElementById('spec-material-title');
    const specDesc = document.getElementById('spec-material-desc');

    if (materialOpts.length > 0) {
        materialOpts.forEach(opt => {
            opt.addEventListener('click', () => {
                const type = opt.getAttribute('data-type');
                const value = opt.getAttribute('data-value');
                const title = opt.getAttribute('data-title');
                const desc = opt.getAttribute('data-desc');

                // 1. Quitar active de su grupo
                const groupOpts = document.querySelectorAll(`.material-opt[data-type="${type}"]`);
                groupOpts.forEach(o => o.classList.remove('active'));
                opt.classList.add('active');

                // 2. Conmutar textura en la viñeta
                if (type === 'wall') {
                    vignetteWall.className = 'vignette-element element-wall'; // Reset
                    vignetteWall.classList.add(`active-${value}`);
                } else if (type === 'counter') {
                    vignetteCounter.className = 'vignette-element element-counter';
                    vignetteCounter.classList.add(`active-${value}`);
                } else if (type === 'floor') {
                    vignetteFloor.className = 'vignette-element element-floor';
                    vignetteFloor.classList.add(`active-${value}`);
                }

                // 3. Actualizar ficha técnica con animación sutil de fundido
                specTitle.style.opacity = '0';
                specDesc.style.opacity = '0';
                setTimeout(() => {
                    specTitle.textContent = title;
                    specDesc.textContent = desc;
                    specTitle.style.opacity = '1';
                    specDesc.style.opacity = '1';
                }, 200);
            });
        });

        specTitle.style.transition = 'opacity 0.3s ease';
        specDesc.style.transition = 'opacity 0.3s ease';
    }



    /* ==========================================================================
       11. MOTOR DE PROYECCIÓN CILÍNDRICA VR 360 (VISTA PANORÁMICA REAL EN CANVAS)
       ========================================================================== */
    const vrCanvas = document.getElementById('vr-panoramic-viewer');
    let vrCtx = null;
    let yaw = 0; // Rotación horizontal
    let pitch = 0; // Rotación vertical (límite)
    let isVRDragging = false;
    let lastVRX = 0, lastVRY = 0;
    let yawVelocity = 0;          // Inercia que decae tras soltar el arrastre
    let lastVRInteraction = 0;    // Marca temporal de la última interacción
    const VR_IDLE = 2200;         // ms de inactividad antes de reanudar el paneo automático
    const vrInstruction = document.querySelector('#vr-360-pane .interactive-3d-instruction');

    // Cargar imagen panorámica real
    const vrImg = new Image();
    let vrImgLoaded = false;
    vrImg.src = 'img/vr_pano.png';
    vrImg.onload = () => {
        vrImgLoaded = true;
        renderVR();
    };

    // Ficha redonda helper para los hotspots
    function roundRect(ctx, x, y, width, height, radius) {
        ctx.beginPath();
        ctx.moveTo(x + radius, y);
        ctx.lineTo(x + width - radius, y);
        ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
        ctx.lineTo(x + width, y + height - radius);
        ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
        ctx.lineTo(x + radius, y + height);
        ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
        ctx.lineTo(x, y + radius);
        ctx.quadraticCurveTo(x, y, x + radius, y);
        ctx.closePath();
    }

    // Listado de puntos calientes de arquitectura
    const hotspots = [
        { angle: 0.1, pitch: 0.05, label: "Isla Monolítica", desc: "Mármol Calacatta Calidad Extra" },
        { angle: -1.2, pitch: 0.15, label: "Suelo de Roble", desc: "Roble Francés en Espiga 45°" },
        { angle: 0.8, pitch: -0.22, label: "Foseado LED", desc: "Iluminación indirecta oculta a 2700K" },
        { angle: -0.5, pitch: -0.05, label: "Revestimiento", desc: "Blanco Cálido Mineral transpirable" },
        { angle: 2.2, pitch: -0.15, label: "Climatización", desc: "Rejillas invisibles de falso techo" }
    ];

    // Movimiento de cámara: inercia tras el arrastre + paneo automático cinematográfico
    const updateVRMotion = () => {
        if (isVRDragging) return;
        const idle = Date.now() - lastVRInteraction > VR_IDLE;
        if (Math.abs(yawVelocity) > 0.00006) {
            yaw += yawVelocity;
            yawVelocity *= 0.94; // fricción → inercia natural
        } else if (idle && !prefersReducedMotion) {
            yaw += 0.0011; // paneo lento tipo tour
        }
        // El encuadre regresa poco a poco al horizonte cuando está inactivo
        if (idle && Math.abs(pitch) > 0.002) {
            pitch *= 0.985;
        }
    };

    let vrAnimationId = null;
    const startVRAnimation = () => {
        if (!vrAnimationId) {
            const loop = () => {
                updateVRMotion();
                renderVR();
                vrAnimationId = requestAnimationFrame(loop);
            };
            loop();
        }
    };
    
    const stopVRAnimation = () => {
        if (vrAnimationId) {
            cancelAnimationFrame(vrAnimationId);
            vrAnimationId = null;
        }
    };

    const resizeVRCanvas = () => {
        if (vrCanvas && vrCanvas.parentElement) {
            vrCanvas.width = vrCanvas.parentElement.offsetWidth;
            vrCanvas.height = vrCanvas.parentElement.offsetHeight;
            renderVR();
        }
    };

    if (vrCanvas) {
        vrCtx = vrCanvas.getContext('2d');
        
        resizeVRCanvas();
        window.addEventListener('resize', resizeVRCanvas);

        const vrStart = (x, y) => {
            isVRDragging = true;
            lastVRX = x;
            lastVRY = y;
            yawVelocity = 0;
            lastVRInteraction = Date.now();
            vrCanvas.style.cursor = 'grabbing';
            if (vrInstruction) vrInstruction.classList.add('faded'); // ocultar la pista al interactuar
        };

        const vrMove = (x, y) => {
            if (!isVRDragging) return;
            const deltaX = x - lastVRX;
            const deltaY = y - lastVRY;

            // Invertimos dirección de arrastre para simular arrastre de cámara natural
            yaw -= deltaX * 0.0035;
            pitch += deltaY * 0.0035;
            pitch = Math.max(-0.5, Math.min(0.5, pitch));

            yawVelocity = -deltaX * 0.0035; // guardamos velocidad para la inercia al soltar
            lastVRInteraction = Date.now();

            lastVRX = x;
            lastVRY = y;
        };

        const vrEnd = () => {
            isVRDragging = false;
            lastVRInteraction = Date.now();
            vrCanvas.style.cursor = 'grab';
        };

        vrCanvas.addEventListener('mousedown', (e) => vrStart(e.clientX, e.clientY));
        window.addEventListener('mousemove', (e) => vrMove(e.clientX, e.clientY));
        window.addEventListener('mouseup', vrEnd);

        vrCanvas.addEventListener('touchstart', (e) => {
            const touch = e.touches[0];
            vrStart(touch.clientX, touch.clientY);
        });
        window.addEventListener('touchmove', (e) => {
            const touch = e.touches[0];
            vrMove(touch.clientX, touch.clientY);
        });
        window.addEventListener('touchend', vrEnd);

        const vrButton = (fn) => () => { fn(); yawVelocity = 0; lastVRInteraction = Date.now(); renderVR(); };
        document.getElementById('vr-ctrl-left').addEventListener('click', vrButton(() => { yaw += 0.15; }));
        document.getElementById('vr-ctrl-right').addEventListener('click', vrButton(() => { yaw -= 0.15; }));
        document.getElementById('vr-ctrl-up').addEventListener('click', vrButton(() => { pitch = Math.min(0.5, pitch + 0.1); }));
        document.getElementById('vr-ctrl-down').addEventListener('click', vrButton(() => { pitch = Math.max(-0.5, pitch - 0.1); }));
        document.getElementById('vr-ctrl-reset').addEventListener('click', vrButton(() => { yaw = 0; pitch = 0; }));
    }

    function renderVR() {
        if (!vrCanvas || !vrCtx) return;
        
        const w = vrCanvas.width;
        const h = vrCanvas.height;
        
        if (!vrImgLoaded) {
            // Fondo elegante de carga
            vrCtx.fillStyle = '#031E26';
            vrCtx.fillRect(0, 0, w, h);
            vrCtx.fillStyle = '#2FB7A3';
            vrCtx.font = '400 12px Outfit';
            vrCtx.textAlign = 'center';
            vrCtx.fillText('Cargando Entorno Virtual 360°...', w / 2, h / 2);
            return;
        }

        // 1. Proyección de la textura panorámica real
        const srcW = vrImg.width * 0.25; 
        const srcH = vrImg.height * 0.6; 
        
        let x = (yaw / (2 * Math.PI)) * vrImg.width;
        x = ((x % vrImg.width) + vrImg.width) % vrImg.width;
        
        const maxPitchShift = vrImg.height * 0.18;
        const y = (vrImg.height - srcH) / 2 - pitch * maxPitchShift;
        
        vrCtx.clearRect(0, 0, w, h);
        
        if (x + srcW <= vrImg.width) {
            vrCtx.drawImage(vrImg, x, y, srcW, srcH, 0, 0, w, h);
        } else {
            const part1W = vrImg.width - x;
            const part2W = srcW - part1W;
            const canvasPart1W = (part1W / srcW) * w;
            const canvasPart2W = w - canvasPart1W;
            
            vrCtx.drawImage(vrImg, x, y, part1W, srcH, 0, 0, canvasPart1W, h);
            vrCtx.drawImage(vrImg, 0, y, part2W, srcH, canvasPart1W, 0, canvasPart2W, h);
        }

        // Atmósfera: viñeta radial para dar profundidad e inmersión cinematográfica
        const vig = vrCtx.createRadialGradient(w / 2, h * 0.5, h * 0.25, w / 2, h * 0.5, h * 0.92);
        vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
        vig.addColorStop(1, 'rgba(2, 6, 8, 0.5)');
        vrCtx.fillStyle = vig;
        vrCtx.fillRect(0, 0, w, h);

        // 2. Proyección de Hotspots Holográficos
        const fov = Math.PI / 2;
        
        hotspots.forEach(hs => {
            let relAngle = hs.angle - yaw;
            while (relAngle < -Math.PI) relAngle += Math.PI * 2;
            while (relAngle > Math.PI) relAngle -= Math.PI * 2;

            if (Math.abs(relAngle) < fov / 2) {
                const screenX = w / 2 + (relAngle / (fov / 2)) * (w / 2);
                const screenY = h / 2 + (hs.pitch - pitch) * h * 0.9;

                // Anillo exterior pulsante
                const pulse = 8 + Math.sin(Date.now() * 0.005) * 3;
                vrCtx.beginPath();
                vrCtx.arc(screenX, screenY, pulse, 0, Math.PI * 2);
                vrCtx.strokeStyle = 'rgba(47, 183, 163, 0.45)';
                vrCtx.lineWidth = 1.5;
                vrCtx.stroke();

                // Punto central sólido
                vrCtx.beginPath();
                vrCtx.arc(screenX, screenY, 4, 0, Math.PI * 2);
                vrCtx.fillStyle = '#2FB7A3';
                vrCtx.fill();

                // Tarjeta de información flotante
                vrCtx.fillStyle = 'rgba(7, 10, 11, 0.88)';
                vrCtx.strokeStyle = 'rgba(47, 183, 163, 0.35)';
                vrCtx.lineWidth = 1;
                
                const labelText = hs.label;
                const descText = hs.desc;
                
                vrCtx.textAlign = 'left';
                vrCtx.font = '500 10px Outfit';
                const labelWidth = vrCtx.measureText(labelText).width;
                vrCtx.font = '300 8px Inter';
                const descWidth = vrCtx.measureText(descText).width;
                
                const cardW = Math.max(labelWidth, descWidth) + 16;
                const cardH = 28;
                const cardX = screenX - cardW / 2;
                const cardY = screenY - cardH - 12;

                roundRect(vrCtx, cardX, cardY, cardW, cardH, 4);
                vrCtx.fill();
                vrCtx.stroke();

                // Conector
                vrCtx.beginPath();
                vrCtx.moveTo(screenX, screenY - 12);
                vrCtx.lineTo(screenX, screenY - 4);
                vrCtx.strokeStyle = 'rgba(47, 183, 163, 0.6)';
                vrCtx.stroke();

                // Dibujar Textos
                vrCtx.fillStyle = '#F7F5F0';
                vrCtx.font = '500 10px Outfit';
                vrCtx.fillText(labelText, cardX + 8, cardY + 11);
                vrCtx.fillStyle = '#8A999C';
                vrCtx.font = '300 8px Inter';
                vrCtx.fillText(descText, cardX + 8, cardY + 22);
            }
        });
    }

    /* ==========================================================================
       12. PLANO TÉCNICO ARQUITECTÓNICO (CANVAS — estilo AutoCAD / TLAN)
       ========================================================================== */
    const floorPlanCanvas = document.getElementById('floor-plan-canvas');

    function drawFloorPlan(canvas) {
        if (!canvas) return;
        const parent = canvas.parentElement;
        canvas.width  = parent ? parent.offsetWidth  : 900;
        canvas.height = parent ? parent.offsetHeight : 480;
        const W = canvas.width, H = canvas.height;
        const ctx = canvas.getContext('2d');

        // — Color palette TLAN —
        const BG       = '#031E26';
        const WALL_C   = '#dcd7cc';        // warm white wall fill
        const FLOOR_C  = '#052130';        // interior floor
        const TERR_C   = '#031c26';        // terrace
        const ACCENT   = '#2FB7A3';        // teal
        const LABEL    = 'rgba(231,236,234,0.88)';
        const DIM      = 'rgba(47,183,163,0.7)';
        const FURN     = 'rgba(47,183,163,0.13)';
        const FURN_L   = 'rgba(47,183,163,0.55)';

        // — Scale & origin —
        const APT_W = 12.0, APT_H = 8.0; // apartment meters
        const MX = 58, MY = 40;
        const scale = Math.min((W - MX*2) / APT_W, (H - MY*2) / APT_H);
        const ox = (W - APT_W * scale) / 2;
        const oy = (H - APT_H * scale) / 2;
        const X = m => ox + m * scale;
        const Y = m => oy + m * scale;
        const S = m => m * scale;
        const WT  = Math.max(4, S(0.20)); // exterior wall thick
        const WTi = Math.max(3, S(0.14)); // interior wall thick

        // — Background —
        ctx.fillStyle = BG;
        ctx.fillRect(0, 0, W, H);

        // — Blueprint grid (very faint) —
        ctx.strokeStyle = 'rgba(47,183,163,0.045)';
        ctx.lineWidth = 0.5;
        for (let i = -2; i < APT_W + 3; i++) {
            ctx.beginPath(); ctx.moveTo(X(i), 0); ctx.lineTo(X(i), H); ctx.stroke();
        }
        for (let j = -2; j < APT_H + 3; j++) {
            ctx.beginPath(); ctx.moveTo(0, Y(j)); ctx.lineTo(W, Y(j)); ctx.stroke();
        }

        // — Room fills —
        // Interior floor
        ctx.fillStyle = FLOOR_C;
        ctx.fillRect(X(0), Y(1.8), S(APT_W), S(APT_H - 1.8));
        // Terrace
        ctx.fillStyle = TERR_C;
        ctx.fillRect(X(0), Y(0), S(APT_W), S(1.8));
        // Terrace diagonal hatch
        ctx.save();
        ctx.beginPath(); ctx.rect(X(0), Y(0), S(APT_W), S(1.8)); ctx.clip();
        ctx.strokeStyle = 'rgba(47,183,163,0.16)'; ctx.lineWidth = 0.7;
        for (let d = -2; d < APT_W + 2; d += 0.5) {
            ctx.beginPath(); ctx.moveTo(X(d), Y(0)); ctx.lineTo(X(d) + S(1.8), Y(1.8)); ctx.stroke();
        }
        ctx.restore();
        // Bathroom slightly darker
        ctx.fillStyle = 'rgba(3,14,20,0.55)';
        ctx.fillRect(X(7.8)+WT/2, Y(5.6)+WTi/2, S(2.4)-WT, S(APT_H-5.6)-WT/2);
        ctx.fillRect(X(10.2)+WTi/2, Y(5.6)+WTi/2, S(1.8)-WT/2, S(APT_H-5.6)-WT/2);

        // — Helper: fill wall rectangle —
        const fillWall = (x1, y1, x2, y2, thick, vert) => {
            ctx.fillStyle = WALL_C;
            if (vert) ctx.fillRect(X(x1) - thick/2, Y(y1), thick, Y(y2) - Y(y1));
            else       ctx.fillRect(X(x1), Y(y1) - thick/2, X(x2) - X(x1), thick);
        };

        // — Exterior walls —
        fillWall(0, 0, APT_W, 0, WT, false);          // top
        fillWall(0, APT_H, APT_W, APT_H, WT, false);  // bottom
        fillWall(0, 0, 0, APT_H, WT, true);            // left
        fillWall(APT_W, 0, APT_W, APT_H, WT, true);   // right

        // — Interior walls —
        fillWall(7.8, 1.8, 7.8, APT_H, WTi, true);   // living ↔ bedroom/bath
        fillWall(7.8, 5.6, APT_W, 5.6, WTi, false);  // bedroom ↔ bathroom
        fillWall(10.2, 5.6, 10.2, APT_H, WTi, true); // bath ↔ closet

        // — Windows: clear wall gap + 3 teal lines —
        const drawWindow = (x, y, len, horiz) => {
            const thick = horiz ? WT : WTi;
            ctx.fillStyle = BG;
            if (horiz) ctx.fillRect(X(x), Y(y) - thick/2, S(len), thick);
            else        ctx.fillRect(X(x) - thick/2, Y(y), thick, S(len));
            ctx.strokeStyle = ACCENT; ctx.lineWidth = 1.2;
            for (let i = -1; i <= 1; i++) {
                ctx.beginPath();
                if (horiz) { ctx.moveTo(X(x), Y(y)+i*2.5); ctx.lineTo(X(x+len), Y(y)+i*2.5); }
                else        { ctx.moveTo(X(x)+i*2.5, Y(y)); ctx.lineTo(X(x)+i*2.5, Y(y+len)); }
                ctx.stroke();
            }
        };
        drawWindow(1.5, 0, 3.5, true);        // terrace top
        drawWindow(6, 0, 2.5, true);           // terrace top right
        drawWindow(1.5, APT_H, 2.5, true);    // living bottom window
        drawWindow(8.5, APT_H, 2.0, true);    // bedroom bottom window
        drawWindow(0, 3, 2.2, false);          // living left window

        // — Terrace glass wall (large sliding doors) —
        ctx.fillStyle = BG;
        ctx.fillRect(X(2), Y(1.8)-WT/2, S(5), WT);
        ctx.strokeStyle = ACCENT; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(X(2), Y(1.8)); ctx.lineTo(X(7), Y(1.8)); ctx.stroke();
        ctx.setLineDash([5,3]); ctx.lineWidth = 0.8;
        ctx.strokeStyle = 'rgba(47,183,163,0.4)';
        ctx.beginPath(); ctx.moveTo(X(2), Y(1.8)-S(0.5)); ctx.lineTo(X(4.5), Y(1.8)-S(0.5)); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(X(4.5), Y(1.8)-S(0.5)); ctx.lineTo(X(7), Y(1.8)-S(0.5)); ctx.stroke();
        ctx.setLineDash([]);

        // — Doors (gap + leaf + swing arc) —
        const drawDoor = (hx, hy, len, angleLeaf, angleSweep, clearHoriz, clearDir) => {
            // Clear wall gap
            ctx.fillStyle = BG;
            if (clearHoriz) ctx.fillRect(X(hx)-WT/2, Y(hy), WT, S(len)*clearDir);
            else             ctx.fillRect(X(hx), Y(hy)-WT/2, S(len)*clearDir, WT);
            // Door leaf
            const r = S(len);
            ctx.strokeStyle = WALL_C; ctx.lineWidth = 1.5;
            const a1 = angleLeaf * Math.PI / 180;
            const a2 = angleSweep * Math.PI / 180;
            ctx.beginPath();
            ctx.moveTo(X(hx), Y(hy));
            ctx.lineTo(X(hx) + r*Math.cos(a1), Y(hy) + r*Math.sin(a1));
            ctx.stroke();
            // Swing arc
            ctx.setLineDash([3,2]);
            ctx.strokeStyle = 'rgba(220,215,204,0.35)';
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.arc(X(hx), Y(hy), r, a1, a2);
            ctx.stroke();
            ctx.setLineDash([]);
        };
        // Entry door on bottom left wall
        ctx.fillStyle = BG;
        ctx.fillRect(X(0.9), Y(APT_H)-WT/2, S(0.9), WT);
        ctx.strokeStyle = WALL_C; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(X(0.9), Y(APT_H)); ctx.lineTo(X(0.9), Y(APT_H)-S(0.9)); ctx.stroke();
        ctx.setLineDash([3,2]); ctx.strokeStyle='rgba(220,215,204,0.35)'; ctx.lineWidth=0.8;
        ctx.beginPath(); ctx.arc(X(0.9), Y(APT_H), S(0.9), -Math.PI/2, 0); ctx.stroke();
        ctx.setLineDash([]);
        // Bedroom door
        ctx.fillStyle = BG; ctx.fillRect(X(7.8)-WTi/2, Y(3.2), WTi, S(0.85));
        ctx.strokeStyle = WALL_C; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(X(7.8), Y(3.2)); ctx.lineTo(X(7.8)+S(0.85), Y(3.2)); ctx.stroke();
        ctx.setLineDash([3,2]); ctx.strokeStyle='rgba(220,215,204,0.35)'; ctx.lineWidth=0.8;
        ctx.beginPath(); ctx.arc(X(7.8), Y(3.2), S(0.85), 0, Math.PI/2); ctx.stroke();
        ctx.setLineDash([]);
        // Bathroom door
        ctx.fillStyle = BG; ctx.fillRect(X(7.8)-WTi/2, Y(6.2), WTi, S(0.8));
        ctx.strokeStyle = WALL_C; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(X(7.8), Y(6.2)); ctx.lineTo(X(7.8)+S(0.8), Y(6.2)); ctx.stroke();
        ctx.setLineDash([3,2]); ctx.strokeStyle='rgba(220,215,204,0.35)'; ctx.lineWidth=0.8;
        ctx.beginPath(); ctx.arc(X(7.8), Y(6.2), S(0.8), 0, Math.PI/2); ctx.stroke();
        ctx.setLineDash([]);

        // — Furniture (top-down symbols) —
        ctx.fillStyle = FURN;
        ctx.strokeStyle = FURN_L;
        ctx.lineWidth = 0.9;

        // Kitchen island
        ctx.fillRect(X(1), Y(5.6), S(2.6), S(0.9));
        ctx.strokeRect(X(1), Y(5.6), S(2.6), S(0.9));
        ctx.beginPath(); ctx.moveTo(X(1), Y(5.9)); ctx.lineTo(X(3.6), Y(5.9)); ctx.stroke();

        // Kitchen counter (left wall)
        ctx.fillRect(X(0.18), Y(2.0), S(0.65), S(3.0));
        ctx.strokeRect(X(0.18), Y(2.0), S(0.65), S(3.0));
        // Burners
        [[0.38,2.5],[0.38,3.2],[0.38,3.9],[0.38,4.6]].forEach(([bx,by]) => {
            ctx.beginPath(); ctx.arc(X(bx), Y(by), S(0.18), 0, Math.PI*2); ctx.stroke();
        });

        // Dining table (round) + chairs
        ctx.beginPath(); ctx.arc(X(5), Y(3.8), S(1.0), 0, Math.PI*2); ctx.fill(); ctx.stroke();
        [[5,2.55],[5,5.05],[3.75,3.8],[6.25,3.8]].forEach(([cx,cy]) => {
            ctx.fillRect(X(cx)-S(0.2), Y(cy)-S(0.19), S(0.4), S(0.38));
            ctx.strokeRect(X(cx)-S(0.2), Y(cy)-S(0.19), S(0.4), S(0.38));
        });

        // Sofa (L-shape)
        ctx.fillRect(X(0.5), Y(2.1), S(3.0), S(0.85));
        ctx.strokeRect(X(0.5), Y(2.1), S(3.0), S(0.85));
        ctx.fillRect(X(3.1), Y(2.1), S(0.85), S(2.2));
        ctx.strokeRect(X(3.1), Y(2.1), S(0.85), S(2.2));

        // Bed
        ctx.fillRect(X(8.2), Y(2.1), S(1.8), S(2.0));
        ctx.strokeRect(X(8.2), Y(2.1), S(1.8), S(2.0));
        ctx.fillStyle = FURN_L;
        ctx.fillRect(X(8.2), Y(2.1), S(1.8), S(0.18)); // headboard
        ctx.fillStyle = FURN;
        [[8.6, 2.6],[9.6, 2.6]].forEach(([px2, py2]) => {
            ctx.beginPath(); ctx.ellipse(X(px2), Y(py2), S(0.28), S(0.2), 0, 0, Math.PI*2);
            ctx.fill(); ctx.stroke();
        });
        // Nightstand
        ctx.fillRect(X(10.0), Y(2.6), S(0.5), S(0.5)); ctx.strokeRect(X(10.0), Y(2.6), S(0.5), S(0.5));

        // Toilet
        ctx.beginPath(); ctx.ellipse(X(8.9), Y(7.2), S(0.38), S(0.58), 0, 0, Math.PI*2);
        ctx.fill(); ctx.stroke();

        // Shower (with X cross)
        ctx.fillRect(X(8.0), Y(5.8), S(1.5), S(1.5)); ctx.strokeRect(X(8.0), Y(5.8), S(1.5), S(1.5));
        ctx.setLineDash([2,3]); ctx.strokeStyle = 'rgba(47,183,163,0.3)';
        ctx.beginPath(); ctx.moveTo(X(8.0), Y(5.8)); ctx.lineTo(X(9.5), Y(7.3)); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(X(9.5), Y(5.8)); ctx.lineTo(X(8.0), Y(7.3)); ctx.stroke();
        ctx.setLineDash([]); ctx.strokeStyle = FURN_L;

        // Closet hanging rail
        ctx.beginPath(); ctx.moveTo(X(10.4), Y(5.9)); ctx.lineTo(X(11.8), Y(5.9)); ctx.stroke();
        ctx.beginPath(); ctx.arc(X(11.1), Y(5.9), S(0.12), 0, Math.PI*2); ctx.stroke();

        // — Room labels —
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const fs = n => Math.max(7, S(n));

        ctx.font = `600 ${fs(0.29)}px "Outfit", sans-serif`;
        ctx.fillStyle = LABEL;
        ctx.fillText('SALÓN — COCINA', X(3.9), Y(5.0));

        ctx.font = `500 ${fs(0.26)}px "Outfit", sans-serif`;
        ctx.fillText('COMEDOR', X(5.0), Y(3.8));

        ctx.font = `600 ${fs(0.27)}px "Outfit", sans-serif`;
        ctx.fillStyle = 'rgba(47,183,163,0.85)';
        ctx.fillText('TERRAZA', X(6), Y(0.9));

        ctx.fillStyle = LABEL;
        ctx.fillText('DORMITORIO', X(9.9), Y(2.9));
        ctx.font = `400 ${fs(0.2)}px "Outfit", sans-serif`;
        ctx.fillStyle = 'rgba(47,183,163,0.7)';
        ctx.fillText('PRINCIPAL', X(9.9), Y(3.25));

        ctx.font = `500 ${fs(0.23)}px "Outfit", sans-serif`;
        ctx.fillStyle = LABEL;
        ctx.fillText('BAÑO', X(9.0), Y(7.15));
        ctx.fillText('ARMARIO', X(11.1), Y(7.15));

        // — Dimension lines —
        const drawDim = (x1, y1, x2, y2, text, offX, offY) => {
            const mx2 = (X(x1)+X(x2))/2, my2 = (Y(y1)+Y(y2))/2;
            ctx.strokeStyle = DIM; ctx.lineWidth = 0.65;
            ctx.setLineDash([4,3]);
            ctx.beginPath(); ctx.moveTo(X(x1), Y(y1)); ctx.lineTo(X(x2), Y(y2)); ctx.stroke();
            ctx.setLineDash([]);
            // Arrowheads
            const ang = Math.atan2(Y(y2)-Y(y1), X(x2)-X(x1));
            [[X(x1), Y(y1), ang], [X(x2), Y(y2), ang+Math.PI]].forEach(([ax, ay, a]) => {
                ctx.beginPath();
                ctx.moveTo(ax, ay);
                ctx.lineTo(ax+7*Math.cos(a+0.4), ay+7*Math.sin(a+0.4));
                ctx.moveTo(ax, ay);
                ctx.lineTo(ax+7*Math.cos(a-0.4), ay+7*Math.sin(a-0.4));
                ctx.stroke();
            });
            ctx.fillStyle = DIM;
            ctx.font = `${Math.max(7, S(0.19))}px "Inter", sans-serif`;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(text, mx2+S(offX), my2+S(offY));
        };

        drawDim(0, APT_H+0.5, APT_W, APT_H+0.5, '12,00 m', 0, 0.3);
        drawDim(-0.6, 0, -0.6, APT_H, '8,00 m', -0.8, 0);
        drawDim(0, APT_H+0.95, 7.8, APT_H+0.95, '7,80 m', 0, 0.3);
        drawDim(7.8, APT_H+0.95, APT_W, APT_H+0.95, '4,20 m', 0, 0.3);

        // — Scale bar —
        const sbX = X(0.2), sbY = H - 24, sbLen = S(3);
        ctx.strokeStyle = ACCENT; ctx.fillStyle = ACCENT;
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(sbX, sbY); ctx.lineTo(sbX+sbLen, sbY); ctx.stroke();
        for (let i = 0; i <= 3; i++) {
            ctx.beginPath(); ctx.moveTo(sbX+S(i), sbY-4); ctx.lineTo(sbX+S(i), sbY+4); ctx.stroke();
        }
        ctx.fillRect(sbX, sbY-3, S(1), 6);
        ctx.fillRect(sbX+S(2), sbY-3, S(1), 6);
        ctx.fillStyle = DIM;
        ctx.font = `${Math.max(7,S(0.19))}px "Inter"`;
        ctx.textAlign = 'center';
        ctx.fillText('0', sbX, sbY+13); ctx.fillText('3 m', sbX+sbLen, sbY+13);
        ctx.fillStyle = 'rgba(47,183,163,0.6)';
        ctx.font = `${Math.max(6,S(0.17))}px "Inter"`;
        ctx.fillText('ESCALA 1:50', sbX+sbLen/2, sbY+22);

        // — North arrow —
        const naX = W - 34, naY = H - 52, naR = 13;
        ctx.strokeStyle = ACCENT; ctx.fillStyle = ACCENT; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(naX, naY-naR); ctx.lineTo(naX, naY+naR); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(naX-naR*0.4, naY); ctx.lineTo(naX+naR*0.4, naY); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(naX, naY-naR-2); ctx.lineTo(naX-5, naY); ctx.lineTo(naX+5, naY); ctx.closePath(); ctx.fill();
        ctx.font = `bold ${Math.max(8,S(0.22))}px "Outfit"`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('N', naX, naY+naR+9);

        // — Title block —
        ctx.fillStyle = 'rgba(47,183,163,0.75)';
        ctx.font = `600 ${Math.max(8,S(0.2))}px "Outfit"`;
        ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
        ctx.fillText('TLAN STUDIO · PLANIFICACIÓN TÉCNICA', W - 16, H - 14);
        ctx.fillStyle = 'rgba(231,236,234,0.38)';
        ctx.font = `${Math.max(6,S(0.17))}px "Inter"`;
        ctx.fillText("VIVIENDA TIPO L'EIXAMPLE · BARCELONA", W - 16, H - 4);
    }

    if (floorPlanCanvas) {
        drawFloorPlan(floorPlanCanvas);
        // Redibujar al redimensionar
        window.addEventListener('resize', () => drawFloorPlan(floorPlanCanvas), { passive: true });
    }

    /* ==========================================================================
       12b. COMPARADOR ANTES / DESPUÉS (BEFORE / AFTER COMPARISON SLIDER)
       ========================================================================== */
    const comparisonSlider = document.getElementById('comparison-slider');
    const rangeInput = document.getElementById('slider-bar-input');
    const renderOverlay = document.getElementById('img-render-overlay');
    const dividerLine = document.getElementById('slider-divider-line');

    if (comparisonSlider && rangeInput && renderOverlay && dividerLine) {
        const updateSliderPosition = (val) => {
            renderOverlay.style.clipPath = `inset(0 0 0 ${val}%)`;
            dividerLine.style.left = `${val}%`;
        };

        rangeInput.addEventListener('input', (e) => {
            const val = e.target.value;
            updateSliderPosition(val);
        });

        updateSliderPosition(50);
    }

    /* ==========================================================================
       13. AÑO DINÁMICO EN EL FOOTER
       ========================================================================== */
    const footerYear = document.getElementById('footer-year');
    if (footerYear) {
        footerYear.textContent = new Date().getFullYear();
    }

    /* ==========================================================================
       AUTO-ARRANQUE: el VR inicia directamente al cargar la página
       ========================================================================== */
    if (typeof resizeVRCanvas === 'function') resizeVRCanvas();
    if (typeof startVRAnimation === 'function') startVRAnimation();
});
