document.addEventListener("DOMContentLoaded", () => {

    const startBtn = document.getElementById("startBtn");
    const options = document.querySelectorAll(".domain-option");

    let selectedDomain = "";
    let selectedResumeFile = null;
    const resumeInput = document.getElementById("resumeInput");
    const resumeLabel = document.getElementById("resumeLabel");

    function updateStartState() {
        const canStart = selectedDomain && selectedResumeFile;
        startBtn.disabled = !canStart;
        startBtn.classList.toggle("enabled", canStart);
    }

    /* -------------------------
    DOMAIN SELECTION
    ------------------------- */
    options.forEach(option => {
        option.addEventListener("click", () => {

            options.forEach(o => o.classList.remove("active"));
            option.classList.add("active");

            selectedDomain = option.innerText;

            updateStartState();
        });
    });

    /* -------------------------
    RESUME UPLOAD
    ------------------------- */
    if (resumeInput) {
        resumeInput.addEventListener("change", (event) => {
            const file = event.target.files[0];

            if (!file) {
                selectedResumeFile = null;
                resumeLabel.innerText = "No resume selected.";
                updateStartState();
                return;
            }

            const allowed = ["application/pdf", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"];
            if (!allowed.includes(file.type) && !file.name.match(/\.(pdf|doc|docx)$/i)) {
                alert("Please upload a PDF or DOC/DOCX file.");
                resumeInput.value = "";
                selectedResumeFile = null;
                resumeLabel.innerText = "No resume selected.";
                updateStartState();
                return;
            }

            selectedResumeFile = file;
            resumeLabel.innerText = `Selected: ${file.name}`;
            updateStartState();
        });
    }

    /* -------------------------
    START INTERVIEW
    ------------------------- */
    if (startBtn) {

        startBtn.addEventListener("click", async () => {

            try {

                // 🔴 Validation
                if (!selectedDomain) {
                    alert("Please select an interview domain");
                    return;
                }

                if (!selectedResumeFile) {
                    alert("Please upload your resume before starting the interview");
                    return;
                }

                // 🔥 UPLOAD RESUME FIRST
                const formData = new FormData();
                formData.append("resume", selectedResumeFile);

                const uploadRes = await fetch("http://localhost:3000/api/interview/upload-resume", {
                    method: "POST",
                    body: formData
                });

                const uploadData = await uploadRes.json();

                if (!uploadRes.ok || !uploadData.success) {
                    alert(uploadData.error || "Resume upload failed. Please try again.");
                    return;
                }

                // 🔥 START INTERVIEW API CALL
                const response = await fetch("http://localhost:3000/api/interview/start", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        domain: selectedDomain,
                        resume: uploadData.fileId || uploadData.fileName || ""
                    })
                });

                const data = await response.json();

                console.log("START RESPONSE:", data);

                if (!response.ok) {
                    alert(data.error || "Failed to start interview");
                    return;
                }

                // ✅ STORE DATA
                localStorage.setItem("sessionId", data.sessionId);
                localStorage.setItem("question", data.question);
                localStorage.setItem("domain", selectedDomain);

                if (data.avatar) {
                    localStorage.setItem("avatar", JSON.stringify(data.avatar));
                }

                // ✅ REDIRECT (FINAL STEP)
                window.location.href = "interview.html";

            } catch (error) {
                console.error("Error:", error);
                alert("Server not reachable. Make sure backend is running.");
            }

        });

    }

    /* -------------------------
    NAVBAR ACTIVE LINK
    ------------------------- */
    const sections = document.querySelectorAll("section");
    const navLinks = document.querySelectorAll(".nav-links a");

    window.addEventListener("scroll", () => {

        let current = "";

        sections.forEach(section => {
            const sectionTop = section.offsetTop - 100;

            if (window.scrollY >= sectionTop) {
                current = section.getAttribute("id");
            }
        });

        navLinks.forEach(link => {
            link.classList.remove("active");

            if (link.getAttribute("href") === "#" + current) {
                link.classList.add("active");
            }
        });

    });

});

