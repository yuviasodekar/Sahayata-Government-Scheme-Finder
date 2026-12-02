const API = "http://127.0.0.1:5000";
let matchedSchemes = [];
let profileEligibleSchemes = [];
        const originalTextNodes = new WeakMap();
        const originalPlaceholders = new WeakMap();

        async function translateText(text, lang) {

            if (!text || lang === "en") return text;

            const cacheKey = `${lang}-${text}`;

            if (translationCache[cacheKey]) {
                return translationCache[cacheKey];
            }

            try {
                const response = await fetch(
                    "https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=" +
                    lang +
                    "&dt=t&q=" +
                    encodeURIComponent(text)
                );

                if (!response.ok) {
                    throw new Error("Translation API error");
                }

                const data = await response.json();

                const translated = data[0]
                    .filter(part => part && part[0])
                    .map(part => part[0])
                    .join("");

                translationCache[cacheKey] = translated;

                return translated;

            } catch (error) {
                console.error("Translation failed:", error);
                return text;
            }
        }

        async function loadUserStatus(username){

            const res =
            await fetch(
            `http://127.0.0.1:5000/status/${username}`
            );

            const data = await res.json();

            console.log(data);

        }
        // App State
        let isLoggedIn = false;
        let currentTab = 'home';
        let userProfileData = null;

        // Translations Dictionary
        const translations = {
            en: {
                appTitle: "Sahayata AI", findBenefits: "Find Your Benefits", fillProfileDesc: "Fill out a simple profile to discover government schemes you are eligible for.", getStartedBtn: "Get Started",
                lifeEventTitle: "Situation-Based Scheme Finder",
                lifeEventDesc: "Select your current situation to find additional government schemes based on your needs.",
                analyticsTitle: "Your Benefit Analytics", eligible: "Eligible", applied: "Applied", approved: "Approved", missed: "Missed", estimatedMissed: "Estimated Missed Benefits",
                navHome: "Home", navStatus: "Status", navSettings: "Settings", appStatusTitle: "Application Status", settingsTitle: "Settings"
            },
            mr: {
                appTitle: "सहायता AI", findBenefits: "तुमचे फायदे शोधा", fillProfileDesc: "तुम्ही पात्र असलेल्या सरकारी योजना शोधण्यासाठी एक साधी प्रोफाइल भरा.", getStartedBtn: "सुरू करा",
                lifeEventTitle: "जीवन घटना AI", lifeEventDesc: "तुमच्या सध्याच्या परिस्थितीचे वर्णन करा (उदा., 'माझी नोकरी गेली', 'माझ्या मुलीने कॉलेज सुरू केले'), आणि आमचे AI संबंधित योजना शोधेल.", findAssistanceBtn: "मदत शोधा", describeSituation: "तुमच्या परिस्थितीचे येथे वर्णन करा...",
                analyticsTitle: "तुमचे लाभ विश्लेषण", eligible: "पात्र", applied: "अर्ज केले", approved: "मंजूर", missed: "चुकलेले", estimatedMissed: "अंदाजे चुकलेले लाभ",
                navHome: "मुख्यपृष्ठ", navStatus: "स्थिती", navSettings: "सेटिंग्ज", appStatusTitle: "अर्ज स्थिती", settingsTitle: "सेटिंग्ज"
            },
            hi: {
                appTitle: "सहायता AI", findBenefits: "अपने लाभ खोजें", fillProfileDesc: "जिन सरकारी योजनाओं के लिए आप पात्र हैं, उन्हें खोजने के लिए एक साधारण प्रोफ़ाइल भरें।", getStartedBtn: "शुरू करें",
                lifeEventTitle: "जीवन घटना AI", lifeEventDesc: "अपनी वर्तमान स्थिति का वर्णन करें (उदा., 'मेरी नौकरी चली गई'), और हमारा AI संबंधित योजनाएं ढूंढेगा।", findAssistanceBtn: "सहायता खोजें", describeSituation: "अपनी स्थिति का वर्णन यहां करें...",
                analyticsTitle: "आपका लाभ विश्लेषण", eligible: "पात्र", applied: "आवेदन किया", approved: "मंजूर", missed: "छूट गए", estimatedMissed: "अनुमानित छूटे हुए लाभ",
                navHome: "होम", navStatus: "स्थिति", navSettings: "सेटिंग्स", appStatusTitle: "आवेदन की स्थिति", settingsTitle: "सेटिंग्स"
            },
            ta: {
                appTitle: "சஹாயதா AI", findBenefits: "உங்கள் நன்மைகளை கண்டறியுங்கள்", fillProfileDesc: "நீங்கள் தகுதியான அரசுத் திட்டங்களை அறிய விவரங்களை நிரப்பவும்.", 
                getStartedBtn: "தொடங்கு", lifeEventTitle: "வாழ்க்கை நிகழ்வு AI", lifeEventDesc: "உங்கள் தற்போதைய நிலையை விவரிக்கவும்.", findAssistanceBtn: "உதவி கண்டறி", describeSituation: "உங்கள் நிலையை இங்கே எழுதவும்...", 
                analyticsTitle: "உங்கள் நன்மை பகுப்பாய்வு", eligible: "தகுதி", applied: "விண்ணப்பித்தது", approved: "அங்கீகரிக்கப்பட்டது", missed: "தவறவிட்டது", estimatedMissed: "மதிப்பிடப்பட்ட நன்மைகள்",
                navHome: "முகப்பு", navStatus: "நிலை", navSettings: "அமைப்புகள்", appStatusTitle: "விண்ணப்ப நிலை", settingsTitle: "அமைப்புகள்"
            },
            te: {
                appTitle: "సహాయత AI", findBenefits: "మీ ప్రయోజనాలను కనుగొనండి", fillProfileDesc: "మీకు అర్హత ఉన్న ప్రభుత్వ పథకాలను తెలుసుకోండి.",
                getStartedBtn: "ప్రారంభించండి", lifeEventTitle: "లైఫ్ ఈవెంట్ AI", lifeEventDesc: "మీ పరిస్థితిని వివరించండి.", findAssistanceBtn: "సహాయం కనుగొనండి", describeSituation: "మీ పరిస్థితిని ఇక్కడ వ్రాయండి...",
                analyticsTitle: "మీ ప్రయోజన విశ్లేషణ", eligible: "అర్హులు", applied: "దరఖాస్తు చేసినవి", approved: "ఆమోదించబడినవి", missed: "మిస్ అయినవి", estimatedMissed: "అంచనా ప్రయోజనాలు",
                navHome: "హోమ్", navStatus: "స్థితి", navSettings: "సెట్టింగ్స్", appStatusTitle: "దరఖాస్తు స్థితి", settingsTitle: "సెట్టింగ్స్"
            },
            bn: {
                appTitle: "সহায়তা AI", findBenefits: "আপনার সুবিধা খুঁজুন", fillProfileDesc: "আপনি কোন সরকারি প্রকল্পের জন্য যোগ্য তা জানুন।",
                getStartedBtn: "শুরু করুন", lifeEventTitle: "লাইফ ইভেন্ট AI", lifeEventDesc: "আপনার বর্তমান পরিস্থিতি লিখুন।", findAssistanceBtn: "সহায়তা খুঁজুন", describeSituation: "আপনার পরিস্থিতি এখানে লিখুন...",
                analyticsTitle: "আপনার সুবিধা বিশ্লেষণ", eligible: "যোগ্য", applied: "আবেদন করা হয়েছে", approved: "অনুমোদিত", missed: "মিস হয়েছে", estimatedMissed: "আনুমানিক সুবিধা",
                navHome: "হোম", navStatus: "স্থিতি", navSettings: "সেটিংস", appStatusTitle: "আবেদনের অবস্থা", settingsTitle: "সেটিংস"
            },
            kn: {
                appTitle: "ಸಹಾಯತಾ AI", findBenefits: "ನಿಮ್ಮ ಪ್ರಯೋಜನಗಳನ್ನು ಹುಡುಕಿ", fillProfileDesc: "ನೀವು ಅರ್ಹರಾಗಿರುವ ಯೋಜನೆಗಳನ್ನು ಕಂಡುಹಿಡಿಯಿರಿ.", 
                getStartedBtn: "ಪ್ರಾರಂಭಿಸಿ", lifeEventTitle: "ಜೀವನ ಘಟನೆ AI", lifeEventDesc: "ನಿಮ್ಮ ಪರಿಸ್ಥಿತಿಯನ್ನು ವಿವರಿಸಿ.", findAssistanceBtn: "ಸಹಾಯ ಹುಡುಕಿ", describeSituation: "ನಿಮ್ಮ ಪರಿಸ್ಥಿತಿಯನ್ನು ಇಲ್ಲಿ ಬರೆಯಿರಿ...", 
                analyticsTitle: "ನಿಮ್ಮ ಪ್ರಯೋಜನ ವಿಶ್ಲೇಷಣೆ", eligible: "ಅರ್ಹ", applied: "ಅರ್ಜಿ ಸಲ್ಲಿಸಲಾಗಿದೆ", approved: "ಅನುಮೋದಿತ", missed: "ತಪ್ಪಿದ", estimatedMissed: "ಅಂದಾಜು ಪ್ರಯೋಜನಗಳು",
                navHome: "ಮುಖಪುಟ", navStatus: "ಸ್ಥಿತಿ", navSettings: "ಸೆಟ್ಟಿಂಗ್ಸ್", appStatusTitle: "ಅರ್ಜಿಯ ಸ್ಥಿತಿ", settingsTitle: "ಸೆಟ್ಟಿಂಗ್ಸ್"
            },
            gu: {
                appTitle: "સહાયતા AI", findBenefits: "તમારા લાભો શોધો", fillProfileDesc: "તમે પાત્ર છો તેવી સરકારી યોજનાઓ શોધો.",
                getStartedBtn: "શરૂ કરો", lifeEventTitle: "લાઇફ ઇવેન્ટ AI", lifeEventDesc: "તમારી સ્થિતિનું વર્ણન કરો.", findAssistanceBtn: "મદદ શોધો", describeSituation: "તમારી સ્થિતિ અહીં લખો...",
                analyticsTitle: "તમારા લાભોનું વિશ્લેષણ", eligible: "પાત્ર", applied: "અરજી કરેલ", approved: "મંજૂર", missed: "ચૂકી ગયેલ", estimatedMissed: "અંદાજિત લાભો",
                navHome: "હોમ", navStatus: "સ્થિતિ", navSettings: "સેટિંગ્સ", appStatusTitle: "અરજી સ્થિતિ", settingsTitle: "સેટિંગ્સ"
            },
            pa: {
                appTitle: "ਸਹਾਇਤਾ AI", findBenefits: "ਆਪਣੇ ਲਾਭ ਲੱਭੋ", fillProfileDesc: "ਤੁਸੀਂ ਕਿਹੜੀਆਂ ਯੋਜਨਾਵਾਂ ਲਈ ਯੋਗ ਹੋ, ਜਾਣੋ।",
                getStartedBtn: "ਸ਼ੁਰੂ ਕਰੋ", lifeEventTitle: "ਲਾਈਫ ਇਵੈਂਟ AI", lifeEventDesc: "ਆਪਣੀ ਸਥਿਤੀ ਦੱਸੋ।", findAssistanceBtn: "ਮਦਦ ਲੱਭੋ", describeSituation: "ਆਪਣੀ ਸਥਿਤੀ ਇੱਥੇ ਲਿਖੋ...",
                analyticsTitle: "ਤੁਹਾਡੇ ਲਾਭਾਂ ਦਾ ਵਿਸ਼ਲੇਸ਼ਣ", eligible: "ਯੋਗ", applied: "ਅਰਜ਼ੀ ਦਿੱਤੀ", approved: "ਮਨਜ਼ੂਰ", missed: "ਛੁੱਟੇ ਹੋਏ", estimatedMissed: "ਅੰਦਾਜ਼ੇ ਲਾਭ",
                navHome: "ਹੋਮ", navStatus: "ਸਥਿਤੀ", navSettings: "ਸੈਟਿੰਗਜ਼", appStatusTitle: "ਅਰਜ਼ੀ ਦੀ ਸਥਿਤੀ", settingsTitle: "ਸੈਟਿੰਗਜ਼"
            },
            ml: {
                appTitle: "സഹായത AI", findBenefits: "നിങ്ങളുടെ ആനുകൂല്യങ്ങൾ കണ്ടെത്തുക", fillProfileDesc: "നിങ്ങൾക്ക് അർഹമായ സർക്കാർ പദ്ധതികൾ കണ്ടെത്തുക.",
                getStartedBtn: "തുടങ്ങുക", lifeEventTitle: "ലൈഫ് ഇവന്റ് AI", lifeEventDesc: "നിങ്ങളുടെ സാഹചര്യം വിവരിക്കുക.", findAssistanceBtn: "സഹായം കണ്ടെത്തുക", describeSituation: "നിങ്ങളുടെ സാഹചര്യം ഇവിടെ എഴുതുക...",
                analyticsTitle: "നിങ്ങളുടെ ആനുകൂല്യ വിശകലനം", eligible: "അർഹർ", applied: "അപേക്ഷിച്ചത്", approved: "അംഗീകരിച്ചത്", missed: "നഷ്ടപ്പെട്ടത്", estimatedMissed: "കണക്കാക്കിയ ആനുകൂല്യങ്ങൾ",
                navHome: "ഹോം", navStatus: "നില", navSettings: "ക്രമീകരണങ്ങൾ", appStatusTitle: "അപേക്ഷ നില", settingsTitle: "ക്രമീകരണങ്ങൾ"
            }
        };
           
        const translationCache = {};

        async function applyLanguage() {

            const lang = localStorage.getItem("selectedLanguage") || "en";

            // Get all visible and hidden page text, including dynamic content.
            const walker = document.createTreeWalker(
                document.body,
                NodeFilter.SHOW_TEXT
            );

            const textNodes = [];

            while (walker.nextNode()) {

                const node = walker.currentNode;

                if (!node.nodeValue.trim()) continue;

                if (
                    node.parentElement &&
                    node.parentElement.closest("script, style, noscript")
                ) {
                    continue;
                }

                textNodes.push(node);
            }

            for (const node of textNodes) {

                if (!originalTextNodes.has(node)) {
                    originalTextNodes.set(node, node.nodeValue);
                }

                const originalText = originalTextNodes.get(node);

                if (lang === "en") {
                    node.nodeValue = originalText;
                    continue;
                }

                const leadingSpaces = originalText.match(/^\s*/)[0];
                const trailingSpaces = originalText.match(/\s*$/)[0];
                const cleanText = originalText.trim();

                const translated = await translateText(cleanText, lang);

                // Do not apply an old translation if the user changed language.
                if (
                    localStorage.getItem("selectedLanguage") !== lang
                ) {
                    return;
                }

                node.nodeValue =
                    leadingSpaces + translated + trailingSpaces;
            }

            // Translate input placeholders separately.
            const inputs = document.querySelectorAll("[placeholder]");

            for (const input of inputs) {

                if (!originalPlaceholders.has(input)) {
                    originalPlaceholders.set(input, input.placeholder);
                }

                const original = originalPlaceholders.get(input);

                if (lang === "en") {
                    input.placeholder = original;
                } else {
                    input.placeholder = await translateText(original, lang);
                }
            }
        }

        function showToast(message, type = 'success') {
            const container = document.getElementById('toast-container');
            const toast = document.createElement('div');
            
            const colors = type === 'success' ? 'bg-green-500 text-white' : 'bg-blue-500 text-white';
            const icon = type === 'success' ? 'fa-check-circle' : 'fa-info-circle';

            toast.className = `${colors} px-4 py-3 rounded-lg shadow-lg flex items-center gap-3 toast-slide max-w-xs`;
            toast.innerHTML = `<i class="fa-solid ${icon}"></i><p class="text-sm font-medium">${message}</p>`;
            
            container.appendChild(toast);
            
            setTimeout(() => {
                toast.style.opacity = '0';
                toast.style.transform = 'translateX(100%)';
                toast.style.transition = 'all 0.3s ease';
                setTimeout(() => toast.remove(), 300);
            }, 3000);
        }

        
        async function login() {

            const username = document.getElementById("account-username").value.trim();
            const password = document.getElementById("account-password").value;

            const lang = document.getElementById("language-select").value;

            if (!username || !password) {
                alert("Enter username and password.");
                return;
            }

            try {

                const res = await fetch(`${API}/user/login`, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        username: username,
                        password: password
                    })
                });

                const data = await res.json();

                if (!res.ok) {
                    alert(data.message || "Login failed.");
                    return;
                }

                clearUserDashboardState();
                localStorage.setItem("userName", data.username);
                localStorage.setItem("userProfile", JSON.stringify(data.profile));
                localStorage.setItem("selectedLanguage", lang);

                userProfileData = data.profile;
                isLoggedIn = true;

                await openUserDashboard(lang);

            } catch (error) {

                console.error(error);
                alert("Cannot connect to the server.");

            }
        }


        // CREATE NEW ACCOUNT
        async function registerUser() {

            const username = document.getElementById("account-username").value.trim();
            const password = document.getElementById("account-password").value;

            if (!username || !password) {
                alert("Enter username and password.");
                return;
            }

            if (username.length < 3) {
                alert("Username must contain at least 3 characters.");
                return;
            }

            if (password.length < 8) {
                alert("Password must contain at least 8 characters.");
                return;
            }

            try {

                const res = await fetch(`${API}/user/register`, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        username: username,
                        password: password
                    })
                });

                const data = await res.json();

                if (!res.ok) {
                    alert(data.message || "Registration failed.");
                    return;
                }

                alert("Account created successfully!");

                const lang = document.getElementById("language-select").value;

                clearUserDashboardState();
                localStorage.setItem("userName", username);
                localStorage.setItem("userProfile", JSON.stringify({}));

                userProfileData = {};
                isLoggedIn = true;

                await openUserDashboard(lang);

            } catch (error) {

                console.error(error);
                alert("Cannot connect to the server.");

            }
        }


        // Clear results left by the previous account in this browser.
        function clearUserDashboardState() {
            matchedSchemes = [];
            profileEligibleSchemes = [];
            userProfileData = null;

            ["schemes-container", "ai-results", "applications-list", "notificationList"].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.innerHTML = "";
            });

            const eligibleSection = document.getElementById("eligible-schemes-section");
            if (eligibleSection) eligibleSection.classList.add("hidden");
            const analyticsSection = document.getElementById("analytics-section");
            if (analyticsSection) analyticsSection.classList.add("hidden");

            const aiInput = document.getElementById("ai-input");
            if (aiInput) aiInput.value = "";

            ["eligible-count", "eligible-count-real", "applied-count", "approved-count", "pending-count", "rejected-count"].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.innerText = "0";
            });
        }

        function hasCompleteProfile(profile) {
            return !!(profile && profile.age && profile.gender && profile.state &&
                profile.income !== undefined && profile.income !== null &&
                profile.occupation && profile.disability && profile.widow && profile.caste);
        }

        // Recalculate schemes from the profile belonging to the account that just logged in.
        async function loadProfileEligibleSchemes() {
            if (!hasCompleteProfile(userProfileData)) return;

            const res = await fetch(`${API}/match-schemes`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    ...userProfileData,
                    life_event: "",
                    match_mode: "profile"
                })
            });
            if (!res.ok) throw new Error("Could not load this user's schemes.");

            const schemes = await res.json();
            profileEligibleSchemes = schemes;
            matchedSchemes = schemes;

            document.getElementById("eligible-schemes-section").classList.remove("hidden");
            document.getElementById("analytics-section").classList.remove("hidden");
            document.getElementById("eligible-count").innerText = `${schemes.length} Found`;
            document.getElementById("eligible-count-real").innerText = schemes.length;
            renderSchemes(schemes, "schemes-container");
        }

        // OPEN USER DASHBOARD
        async function openUserDashboard(lang) {

            localStorage.setItem("selectedLanguage", lang);

            document.getElementById("login-view").classList.add("hidden");
            document.getElementById("main-app").classList.remove("hidden");

            document.getElementById("language-select").value = lang;

            await applyLanguage();

            try {
                await loadProfileEligibleSchemes();
            } catch (error) {
                console.error("PROFILE SCHEME LOAD ERROR:", error);
                showToast("Could not load schemes for this account.");
            }

            await renderApplications();
            await loadNotifications();
            await loadUserAnalytics();

            showToast("Successfully logged in.");

        }


        async function continueAsGuest() {
            const lang = document.getElementById("language-select").value;

            localStorage.setItem("selectedLanguage", lang);
            await applyLanguage();

            document.getElementById('login-view').classList.add('hidden');
            document.getElementById('main-app').classList.remove('hidden');

            isLoggedIn = false;
            renderApplications();

            translateText("Continuing as Guest", lang)
            .then(msg => showToast(msg));
        }
        function logout() {

            document.getElementById("main-app").classList.add("hidden");
            document.getElementById("login-view").classList.remove("hidden");

            isLoggedIn = false;
            clearUserDashboardState();

            document.getElementById("eligible-schemes-section").classList.add("hidden");

            switchTab("home");

            // Remove only the active user's information from this browser.
            // Database records and notifications are NOT deleted.
            localStorage.removeItem("userName");
            localStorage.removeItem("userProfile");

            document.getElementById("account-password").value = "";
        }

        function switchTab(tabId) {
            // Hide all tabs
            ['home', 'status', 'settings', 'admin'].forEach(id => {

                const tab = document.getElementById(`tab-${id}`);
                if(tab) tab.classList.add('hidden');

                const nav = document.getElementById(`nav-${id}`);

                if(nav){
                    nav.classList.remove('text-primary');
                    nav.classList.add('text-slate-400');

                    const icon = nav.querySelector('i');
                    if(icon){
                        icon.classList.remove('font-bold');
                    }
                }
            });

            // Show selected tab
            document.getElementById(`tab-${tabId}`).classList.remove('hidden');
            
            // Update Nav styling
            const activeNav = document.getElementById(`nav-${tabId}`);
            activeNav.classList.remove('text-slate-400');
            activeNav.classList.add('text-primary');
            activeNav.querySelector('i').classList.add('font-bold');
            
            // Scroll to top
            document.getElementById('content-area').scrollTop = 0;
            currentTab = tabId;
        }

        function toggleModal(modalId) {
            const modal = document.getElementById(modalId);
            
            // Safety check to prevent errors if a modal is missing
            if (!modal) {
                console.warn(`Modal with ID '${modalId}' not found in the DOM.`);
                return;
            }

            if (modal.classList.contains('hidden')) {
                modal.classList.remove('hidden');
            } else {
                modal.classList.add('hidden');
            }
        }

        function openProfileForm() {

            document.getElementById("profile-form-modal").classList.remove("hidden");

            const profile = userProfileData;

            if (!profile) return;

            const form = document.getElementById("user-profile-form");

            form.elements["name"].value = profile.name || "";
            form.elements["age"].value = profile.age || "";
            form.elements["gender"].value = profile.gender || "Male";
            form.elements["caste"].value = profile.caste || "General";
            form.elements["occupation"].value = profile.occupation || "Student";
            form.elements["disability"].value = profile.disability || "No";
            form.elements["widow"].value = profile.widow || "No";
            form.elements["income"].value = profile.income || "";
            form.elements["state"].value = profile.state || "";

            // Update widow field visibility if your existing function is present.
            if (typeof toggleWidowField === "function") {
                toggleWidowField();
            }
        }

        function closeProfileForm() {
            document.getElementById('profile-form-modal').classList.add('hidden');
        }

        async function submitProfileForm(event) {
            event.preventDefault();

            const formData = new FormData(
                document.getElementById("user-profile-form")
            );

            const userData = {
                name: formData.get("name"),
                age: formData.get("age"),
                gender: formData.get("gender"),
                caste: formData.get("caste"),
                income: formData.get("income"),
                state: formData.get("state"),
                occupation: formData.get("occupation"),
                disability: formData.get("disability"),
                widow: formData.get("widow"),
                life_event: "",
                match_mode: "profile"
            };

            userProfileData = userData;
            const accountUsername = localStorage.getItem("userName");

            if (accountUsername) {

                const saveResponse = await fetch(`${API}/user/profile`, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        username: accountUsername,
                        profile: userData
                    })
                });

                const saveResult = await saveResponse.json();

                if (!saveResponse.ok) {
                    alert(saveResult.message || "Could not save profile.");
                    return;
                }
            }

            localStorage.setItem(
                "userProfile",
                JSON.stringify(userData)
            );

            const language =
                document.getElementById("language-select").value;

            userData.language = language;

            try {

                const res = await fetch(
                    "http://127.0.0.1:5000/match-schemes",
                    {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify(userData)
                    }
                );

                if (!res.ok) {
                    throw new Error("Server error: " + res.status);
                }

                const schemes = await res.json();

                console.log("REAL SCHEMES RECEIVED:", schemes);

                // Store actual schemes
                profileEligibleSchemes = schemes;
                matchedSchemes = schemes;

                // Show eligible section
                document
                    .getElementById("eligible-schemes-section")
                    .classList.remove("hidden");

                // Update count
                document.getElementById("eligible-count").innerText =
                    `${schemes.length} Found`;

                // Render REAL schemes
                renderSchemes(
                    schemes,
                    "schemes-container"
                );
                document
                    .getElementById("analytics-section")
                    .classList.remove("hidden");

                document.getElementById(
                    "eligible-count-real"
                ).innerText = schemes.length;

                await loadUserAnalytics();

                closeProfileForm();

                // Load real application statistics
                await loadUserAnalytics();

                showToast("Profile analyzed successfully!");

            } catch (error) {

                console.error("MATCH ERROR:", error);

                showToast(
                    "Unable to analyze profile. Please try again."
                );
            }
        }

        function renderSchemes(schemes, containerId) {

            const container =
                document.getElementById(containerId);

            container.innerHTML = "";

            if (!schemes || schemes.length === 0) {

                container.innerHTML = `
                    <div class="bg-white border rounded-xl p-5 text-center">
                        <p class="text-slate-500">
                            No eligible schemes found.
                        </p>
                    </div>
                `;

                return;
            }

            schemes.forEach(scheme => {

                const card = document.createElement("div");

                card.className =
                    "bg-white border border-slate-200 rounded-2xl p-5 shadow-sm";

                card.innerHTML = `

                    <div class="flex justify-between items-start mb-2">

                        <div>
                            <h4 class="font-bold text-lg text-dark">
                                ${scheme.scheme_name || "Unnamed Scheme"}
                            </h4>

                            <span class="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded">
                                ${scheme.category || "General"}
                            </span>
                        </div>

                    </div>

                    <p class="text-sm text-slate-600 mb-4">
                        ${scheme.description || ""}
                    </p>

                    <div class="space-y-2 text-sm">

                        <div>
                            <strong>Benefits:</strong>
                            ${scheme.benefits || "Not specified"}
                        </div>

                        <div>
                            <strong>Required Documents:</strong>
                            ${scheme.required_documents || "Not specified"}
                        </div>

                        <div>
                            <strong>Last Date:</strong>
                            ${scheme.last_date || "No deadline"}
                        </div>

                    </div>

                    <button
                        onclick="applyScheme(
                            '${scheme.Scheme_ID}',
                            '${String(scheme.scheme_name).replace(/'/g, "\\'")}'
                        )"
                        class="w-full mt-4 bg-blue-600 text-white py-2 rounded-xl"
                    >
                        Apply Now
                    </button>
                `;

                container.appendChild(card);
                applyLanguage();
            });
        }
        // Show Widow Status only when Female is selected

        function toggleWidowField() {

            const gender = document.getElementById(
                "application-gender"
            ).value;

            const widowField = document.getElementById(
                "widow-field"
            );

            const widowSelect = document.getElementById(
                "application-widow"
            );

            if (gender === "Female") {

                widowField.classList.remove("hidden");

                widowSelect.disabled = false;

                if (!widowSelect.value) {
                    widowSelect.value = "No";
                }

            } else {

                widowField.classList.add("hidden");

                widowSelect.disabled = true;

                widowSelect.value = "";

            }
        }
        // Open application form instead of submitting directly

        function applyScheme(id, name) {

            if (!userProfileData) {

                alert("Please fill your profile first.");

                openProfileForm();

                return;
            }

            const scheme = matchedSchemes.find(
                s => String(s.Scheme_ID) === String(id)
            );

            if (!scheme) {
                alert("Scheme details not found.");
                return;
            }

            const form = document.getElementById(
                "scheme-application-form"
            );

            form.reset();

            // Fill scheme information
            document.getElementById(
                "application-scheme-id"
            ).value = id;

            document.getElementById(
                "application-scheme-name"
            ).value = name;

            document.getElementById(
                "application-user-name"
            ).value = localStorage.getItem("userName") || "";

            // Fill existing user profile information
            const profile = userProfileData;

            document.getElementById("application-full-name").value =
                profile.name || "";

            document.getElementById("application-age").value =
                profile.age || "";

            document.getElementById("application-gender").value =
                profile.gender || "";
                toggleWidowField();

            document.getElementById("application-occupation").value =
                profile.occupation || "";

            document.getElementById("application-income").value =
                profile.income || "";

            document.getElementById("application-state").value =
                profile.state || "";

            document.getElementById("application-caste").value =
                profile.caste || "";

            document.getElementById("application-disability").value =
                profile.disability || "No";

            document.getElementById("application-widow").value =
                profile.widow || "No";

            // Generate document upload fields
            const documentContainer = document.getElementById(
                "application-documents"
            );

            documentContainer.innerHTML = "";

            const requiredDocuments = String(
                scheme.required_documents || ""
            )
            .split(",")
            .map(doc => doc.trim())
            .filter(doc => doc && doc.toLowerCase() !== "nan");

            if (requiredDocuments.length === 0) {

                documentContainer.innerHTML =
                    "<p class='text-sm text-slate-500'>No documents specified for this scheme.</p>";

            } else {

                requiredDocuments.forEach((doc, index) => {

                    const wrapper = document.createElement("div");

                    wrapper.innerHTML = `
                        <label class="block text-sm font-semibold mb-2">
                            ${doc} *
                        </label>

                        <input
                            type="file"
                            name="document_${index}"
                            id="application-document-${index}"
                            accept=".pdf,.jpg,.jpeg,.png"
                            required
                            class="w-full border rounded-lg p-2 text-sm"
                        >

                    `;

                    documentContainer.appendChild(wrapper);

                });

            }

            // Open form
            document.getElementById(
                "application-form-modal"
            ).classList.remove("hidden");
        }


        // Close application form
        function closeApplicationForm() {

            document.getElementById(
                "application-form-modal"
            ).classList.add("hidden");

        }


        // Submit application with documents
        async function submitSchemeApplication(event) {

            event.preventDefault();

            const form = document.getElementById(
                "scheme-application-form"
            );

            const submitButton = document.getElementById(
                "submit-application-button"
            );

            const formData = new FormData(form);

            submitButton.disabled = true;
            submitButton.innerText = "Submitting...";

            try {

                const response = await fetch(
                    `${API}/apply`,
                    {
                        method: "POST",
                        body: formData
                    }
                );

                const result = await response.json();

                if (!response.ok) {

                    alert(result.message || "Application submission failed.");

                    return;
                }

                alert("Application submitted successfully! Your application is pending admin review.");

                closeApplicationForm();

                await loadUserAnalytics();

                await renderApplications();

            } catch (error) {

                console.error("APPLICATION ERROR:", error);

                alert("Unable to submit application. Please try again.");

            } finally {

                submitButton.disabled = false;
                submitButton.innerText = "Submit Application";

            }

        }

        async function analyzeLifeEvent() {

            const input =
                document.getElementById("ai-input").value.trim();

            const resultsContainer =
                document.getElementById("ai-results");

            if (!input) {
                showToast("Please select your situation first.");
                return;
            }

            // User must fill profile first
            if (!hasCompleteProfile(userProfileData)) {

                showToast(
                    "Please fill your profile first."
                );

                openProfileForm();

                return;
            }

            resultsContainer.classList.remove("hidden");

            resultsContainer.innerHTML = `
                <div class="flex items-center justify-center py-6">
                    <i class="fa-solid fa-circle-notch fa-spin mr-2"></i>
                    <span>Finding schemes based on your selected situation...</span>
                </div>
            `;

            try {

                const userData = {
                    ...userProfileData,
                    life_event: input,
                    match_mode: "situation"
                };

                const res = await fetch(
                    "http://127.0.0.1:5000/match-schemes",
                    {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify(userData)
                    }
                );

                if (!res.ok) {
                    throw new Error("API error");
                }

                const schemes = await res.json();

                matchedSchemes = schemes;

                if (schemes.length === 0) {

                    resultsContainer.innerHTML = `
                        <div class="bg-yellow-50 border border-yellow-200 rounded-xl p-4">
                            <p class="font-semibold">
                                No schemes found.
                            </p>

                            <p class="text-sm text-slate-600 mt-1">
                                Your profile was analyzed, but no matching
                                government schemes were found.
                            </p>
                        </div>
                    `;
                    applyLanguage();
                    return;
                }

                resultsContainer.innerHTML = `
                    <div class="mb-4">
                        <span class="bg-green-100 text-green-700
                            text-xs font-bold px-3 py-1 rounded">
                            ${schemes.length} Relevant Schemes Found
                        </span>
                    </div>

                    <div id="ai-schemes-list"
                        class="space-y-3">
                    </div>
                `;

                renderSchemes(
                    schemes,
                    "ai-schemes-list"
                );

                // Update analytics
                await loadUserAnalytics();

            } catch (error) {

                console.error(
                    "SITUATION FINDER ERROR:",
                    error
                );

                resultsContainer.innerHTML = `
                    <p class="text-red-500">
                        Unable to analyze your situation.
                    </p>
                `;
            }
        }

        
        let userApplications = [];
        let currentApplicationFilter = "All";

        async function renderApplications() {

            const container = document.getElementById("applications-list");
            const username = localStorage.getItem("userName");

            if (!username) {
                userApplications = [];
                updateApplicationCounts();
                container.innerHTML = "<p>No applications found.</p>";
                return;
            }

            try {

                const res = await fetch(
                    `${API}/status/${encodeURIComponent(username)}`
                );

                if (!res.ok) {
                    throw new Error("Could not fetch applications");
                }

                const applications = await res.json();

                if (!Array.isArray(applications)) {
                    throw new Error("Invalid application data");
                }

                userApplications = applications;

                updateApplicationCounts();
                displayApplications();

            } catch (error) {

                console.error("APPLICATION STATUS ERROR:", error);

                container.innerHTML =
                    "<p class='text-red-500'>Unable to load applications.</p>";
            }
        }


        // Calculate real counts from database records
        function updateApplicationCounts() {

            const total = userApplications.length;

            const pending = userApplications.filter(
                app => app.status?.toLowerCase() === "pending"
            ).length;

            const approved = userApplications.filter(
                app => app.status?.toLowerCase() === "approved"
            ).length;

            const rejected = userApplications.filter(
                app => app.status?.toLowerCase() === "rejected"
            ).length;

            document.getElementById("filter-all").innerHTML =
                `All (${total})`;

            document.getElementById("filter-pending").innerHTML =
                `Pending (${pending})`;

            document.getElementById("filter-approved").innerHTML =
                `Approved (${approved})`;

            document.getElementById("filter-rejected").innerHTML =
                `Rejected (${rejected})`;

            // Update home analytics too
            document.getElementById("applied-count").innerText = total;
            document.getElementById("approved-count").innerText = approved;
            document.getElementById("pending-count").innerText = pending;

            const rejectedElement = document.getElementById("rejected-count");

            if (rejectedElement) {
                rejectedElement.innerText = rejected;
            }
        }


        // Filter applications
        function filterApplications(status) {

            currentApplicationFilter = status;

            ["All", "Pending", "Approved", "Rejected"].forEach(filter => {

                const button = document.getElementById(
                    `filter-${filter.toLowerCase()}`
                );

                if (filter === status) {
                    button.className =
                        "bg-dark text-white px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap";
                } else {
                    button.className =
                        "bg-white border border-slate-200 text-slate-600 px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap";
                }
            });

            displayApplications();
        }


        // Display filtered application records
        function displayApplications() {

            const container = document.getElementById("applications-list");

            const filtered = currentApplicationFilter === "All"
                ? userApplications
                : userApplications.filter(
                    app => app.status?.toLowerCase() ===
                        currentApplicationFilter.toLowerCase()
                );

            if (filtered.length === 0) {

                container.innerHTML = `
                    <div class="bg-white border rounded-xl p-5 text-center">
                        <p class="text-slate-500">
                            No ${currentApplicationFilter.toLowerCase()}
                            applications found.
                        </p>
                    </div>
                `;

                return;
            }

            container.innerHTML = filtered.map(app => {

                const status = String(app.status || "Pending");

                const statusColor = {
                    pending: "bg-yellow-100 text-yellow-700",
                    approved: "bg-green-100 text-green-700",
                    rejected: "bg-red-100 text-red-700"
                }[status.toLowerCase()] || "bg-slate-100 text-slate-700";

                return `
                    <div class="bg-white border rounded-xl p-4 shadow-sm">

                        <h3 class="font-bold text-slate-800">
                            ${app.scheme_name || "Unnamed Scheme"}
                        </h3>

                        <p class="text-sm text-slate-500 mt-2">
                            Application ID: ${app.id ?? "N/A"}
                        </p>

                        <div class="mt-3">
                            <span class="${statusColor} px-3 py-1 rounded-full text-xs font-semibold">
                                ${status}
                            </span>
                        </div>

                        ${status.toLowerCase() === "rejected" && app.rejection_reason ? `
                            <div class="mt-3 bg-red-50 border border-red-200 rounded-lg p-3">
                                <p class="font-semibold text-red-700">
                                    Rejection Reason:
                                </p>
                                <p class="text-sm text-red-600 mt-1">
                                    ${app.rejection_reason}
                                </p>
                            </div>
                        ` : ""}

                    </div>
                `;
            applyLanguage();
            }).join("");
        }


        // Initialize specific states on load
        document.addEventListener('DOMContentLoaded', async() => {
            const langSelect = document.getElementById("language-select");
            
            // When the language changes, save it and run the new translator
            langSelect.addEventListener("change", async function () {
                localStorage.setItem("selectedLanguage", this.value);
                await applyLanguage();
                const lang = localStorage.getItem("selectedLanguage");

                translateText("Language changed!", lang)
                .then(msg => showToast(msg));
            });

            // Set initial tab UI correctly
            document.getElementById('nav-home').classList.add('text-primary');
            document.getElementById('nav-home').querySelector('i').classList.add('font-bold');
            await applyLanguage();
            setInterval(() => {
                const username = localStorage.getItem("userName");
                if (username && isLoggedIn) {
                    renderApplications();
                    loadNotifications();
                }

            }, 5000);
        });

        function showAdminLogin(){
            document
            .getElementById("admin-login-modal")
            .classList.remove("hidden");
        }

        function closeAdminLogin(){
            document
            .getElementById("admin-login-modal")
            .classList.add("hidden");
        }
     
        async function loadAdminApplications(){

            const res =
            await fetch(
                `${API}/admin/applications`
            );

            const data =
            await res.json();

            let html = "";

            data.forEach(app=>{

                html += `
                <div class="bg-white p-4 rounded-xl mb-3 border">

                    <h3 class="font-bold">
                        ${app.scheme_name}
                    </h3>

                    <p>User:
                    ${app.user_name}</p>

                    <p>Status:
                    ${app.status}</p>

                    <div class="mt-2 flex gap-2">

                        <button
                        onclick="updateStatus(
                        ${app.id},
                        'Approved',
                        '${app.user_name}',
                        '${app.scheme_name}'
                        )"
                        class="bg-green-600 text-white px-3 py-1 rounded">
                        Approve
                        </button>

                        <button
                        onclick="updateStatus(
                        ${app.id},
                        'Rejected',
                        '${app.user_name}',
                        '${app.scheme_name}'
                        )"
                        class="bg-red-600 text-white px-3 py-1 rounded">
                        Reject
                        </button>

                    </div>

                </div>
                `;
            });

            document.getElementById(
            "adminApplications"
            ).innerHTML = html;
        }

        async function updateStatus(
        id,
        status,
        user,
        scheme
        ){

            await fetch(
                `${API}/admin/update-status`,
                {
                    method:"POST",
                    headers:{
                        "Content-Type":"application/json"
                    },
                    body:JSON.stringify({
                        application_id:id,
                        status:status,
                        user_name:user,
                        scheme_name:scheme
                    })
                }
            );

            alert("Status Updated");

            loadAdminApplications();
        }
        
        async function loadNotifications() {

            const username = localStorage.getItem("userName");

            const container = document.getElementById("notificationList");

            if (!username) {
                container.innerHTML = "<p>No notifications yet.</p>";
                await applyLanguage();
                return;
            }

            try {

                const res = await fetch(
                    `${API}/notifications/${encodeURIComponent(username)}`
                );

                if (!res.ok) {
                    throw new Error("Could not load notifications");
                }

                const data = await res.json();

                if (!data.length) {

                    container.innerHTML = `
                        <p>No notifications yet.</p>
                    `;

                } else {

                    container.innerHTML = data.map(n => `
                        <div class="bg-blue-50 p-3 rounded-xl mb-2">
                            ${n.message}
                        </div>
                    `).join("");

                }

                await applyLanguage();

            } catch (error) {

                console.error("NOTIFICATION ERROR:", error);

                container.innerHTML = `
                    <p>Unable to load notifications.</p>
                `;

                await applyLanguage();
            }
        }

        async function adminLogin() {
            const username = document.getElementById("adminUser").value;
            const password = document.getElementById("adminPass").value;

            const res = await fetch("http://127.0.0.1:5000/admin/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ username, password })
            });

            const data = await res.json();

            if(data.success){
                localStorage.setItem(
                    "adminLoggedIn",
                    "true"
                );
                window.location.href="admin.html";
            }
            else{
                alert("Invalid Login");
            }
        }
        async function translateSchemes(schemes, language) {

            if (language === "en") {
                renderSchemes(schemes, "schemes-container");
                return;
            }

            try {

                const response = await fetch(
                    "https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=" +
                    language +
                    "&dt=t&q=" +
                    encodeURIComponent(JSON.stringify(schemes))
                );

                const data = await response.json();
                const translated = JSON.parse(data[0][0][0]);
                renderSchemes(translated, "schemes-container");

            } catch (err) {
                console.error(err);
                renderSchemes(schemes, "schemes-container");
            }
        }
        async function loadUserAnalytics() {

            const username =
                localStorage.getItem("userName");

            if (!username) {
                ["applied-count", "approved-count", "pending-count", "rejected-count"].forEach(id => {
                    const el = document.getElementById(id);
                    if (el) el.innerText = "0";
                });
                return;
            }

            try {

                const res = await fetch(
                    `${API}/user/analytics/${encodeURIComponent(username)}`
                );

                if (!res.ok) {
                    throw new Error("Analytics API failed");
                }

                const data = await res.json();

                console.log(
                    "REAL USER ANALYTICS:",
                    data
                );

                // Update existing analytics cards
                const applied =
                    document.getElementById("applied-count");

                const approved =
                    document.getElementById("approved-count");

                const pending =
                    document.getElementById("pending-count");

                const rejected =
                    document.getElementById("rejected-count");

                if (applied)
                    applied.innerText = data.applied;

                if (approved)
                    approved.innerText = data.approved;

                if (pending)
                    pending.innerText = data.pending;

                if (rejected)
                    rejected.innerText = data.rejected;

            } catch (error) {

                console.error(
                    "Analytics error:",
                    error
                );
            }
        }
document.addEventListener("DOMContentLoaded", function () {

    const gender = document.getElementById("gender");
    const widowContainer = document.getElementById("widow-container");
    const widow = document.getElementById("widow");

    function checkGender() {

        if (gender.value === "Female") {

            widowContainer.style.display = "block";

        } else {

            widowContainer.style.display = "none";

            widow.value = "No";
        }
    }

    gender.addEventListener("change", checkGender);

    checkGender();

});        
// Clear previous situation results when selection changes

document.getElementById("ai-input").addEventListener("change", function () {

    // Clear previous situation results
    const resultsContainer = document.getElementById("ai-results");

    resultsContainer.innerHTML = "";
    resultsContainer.classList.add("hidden");

    // Restore general eligible schemes
    matchedSchemes = profileEligibleSchemes;

    renderSchemes(
        profileEligibleSchemes,
        "schemes-container"
    );

});

// ===================================
// SETTINGS FUNCTIONALITY
// ===================================

// Open language settings
function openLanguageSettings() {

    const currentLanguage =
        localStorage.getItem("selectedLanguage") || "en";

    document.getElementById(
        "settings-language-select"
    ).value = currentLanguage;

    toggleModal("language-modal");
}


// Save selected language
async function saveSettingsLanguage() {

    const language = document.getElementById(
        "settings-language-select"
    ).value;

    localStorage.setItem("selectedLanguage", language);

    // Keep login dropdown synchronized
    document.getElementById("language-select").value = language;

    // Update application language
    await applyLanguage();

    // Update language name in Settings
    const languageNames = {
        en: "English",
        hi: "Hindi",
        mr: "Marathi",
        ta: "Tamil",
        te: "Telugu",
        bn: "Bengali",
        kn: "Kannada",
        gu: "Gujarati",
        pa: "Punjabi",
        ml: "Malayalam"
    };

    document.getElementById("current-language").innerText =
        languageNames[language];

    toggleModal("language-modal");

    showToast("Language updated successfully!");
}


// Help and Support
function showHelpSupport() {

    alert(
        "Help & Support\n\n" +
        "For assistance with Sahayata AI, contact your project administrator."
    );

}

// Privacy Policy
function showPrivacyPolicy() {

    alert(
        "Privacy Policy\n\n" +
        "Sahayata AI uses the information entered by users " +
        "to identify potentially eligible government schemes " +
        "and manage applications."
    );

}

// About Application
function showAboutApp() {

    alert(
        "Sahayata AI\n\n" +
        "AI Poverty Assistance Matcher\n\n" +
        "This application helps users discover government " +
        "schemes based on their personal profile and needs.\n\n" +
        "Developed as a college project."
    );

}
