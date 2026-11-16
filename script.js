
// =====================================
// CLASS WAITLIST SMS NOTIFICATION SYSTEM
// =====================================

// Get HTML Elements
const studentForm = document.getElementById("studentForm");
const studentName = document.getElementById("studentName");
const phoneNumber = document.getElementById("phoneNumber");
const className = document.getElementById("className");

const waitlistBody = document.getElementById("waitlistBody");
const smsHistory = document.getElementById("smsHistory");

const totalStudents = document.getElementById("totalStudents");
const waitingStudents = document.getElementById("waitingStudents");
const availableSeats = document.getElementById("availableSeats");
const totalSMS = document.getElementById("totalSMS");

const seatInput = document.getElementById("seatInput");
const addSeatBtn = document.getElementById("addSeatBtn");
const searchInput = document.getElementById("searchInput");
const formMessage = document.getElementById("formMessage");
const emptyMessage = document.getElementById("emptyMessage");

// Load saved data
let students = JSON.parse(localStorage.getItem("students")) || [];

let notifications =
    JSON.parse(localStorage.getItem("notifications")) || [];

let seats = Number(localStorage.getItem("availableSeats")) || 0;


// Save data in LocalStorage
function saveData() {
    localStorage.setItem("students", JSON.stringify(students));

    localStorage.setItem(
        "notifications",
        JSON.stringify(notifications)
    );

    localStorage.setItem("availableSeats", seats);
}


// =====================================
// STUDENT REGISTRATION
// =====================================

studentForm.addEventListener("submit", function(event) {

    event.preventDefault();

    const name = studentName.value.trim();
    const phone = phoneNumber.value.trim();
    const selectedClass = className.value;

    // Validate phone number
    if (!/^[6-9]\d{9}$/.test(phone)) {
        showMessage("Enter a valid 10-digit Indian mobile number.", "error");
        return;
    }

    // Prevent duplicate active registrations
    const duplicate = students.some(student =>
        student.phone === phone &&
        student.className === selectedClass &&
        student.status === "Waiting"
    );

    if (duplicate) {
        showMessage("This student is already in the waitlist.", "error");
        return;
    }

    // Create student object
    const student = {
        id: Date.now(),
        name: name,
        phone: phone,
        className: selectedClass,
        status: "Waiting",
        date: new Date().toLocaleString()
    };

    // Add student to queue
    students.push(student);

    saveData();

    // Allocate seat if available
    processWaitlist();

    studentForm.reset();

    showMessage("Student added successfully!", "success");

    renderAll();
});


// =====================================
// ADD AVAILABLE SEATS
// =====================================

addSeatBtn.addEventListener("click", function() {

    const newSeats = Number(seatInput.value);

    if (!Number.isInteger(newSeats) || newSeats <= 0) {
        alert("Please enter a valid number of seats.");
        return;
    }

    seats += newSeats;

    seatInput.value = "";

    // Process waiting students
    processWaitlist();

    saveData();
    renderAll();

    alert(newSeats + " seat(s) added successfully!");
});


// =====================================
// PROCESS WAITLIST (FIFO SYSTEM)
// =====================================

function processWaitlist() {

    while (seats > 0) {

        // Find first waiting student
        const nextStudent = students.find(
            student => student.status === "Waiting"
        );

        if (!nextStudent) {
            break;
        }

        // Allocate seat
        nextStudent.status = "Offered";

        seats--;

        // Send mock SMS
        sendMockSMS(nextStudent);
    }

    saveData();
}


// =====================================
// TWILIO MOCK SMS FUNCTION
// =====================================

function sendMockSMS(student) {

    const message =
        `Hello ${student.name}! A seat is now available ` +
        `for your ${student.className} class. ` +
        `Please confirm your enrollment.`;

    // Simulate SMS notification
    const notification = {
        id: Date.now() + Math.random(),
        name: student.name,
        phone: student.phone,
        message: message,
        status: "Sent (Mock)",
        time: new Date().toLocaleString()
    };

    notifications.unshift(notification);

    console.log("TWILIO MOCK SMS");
    console.log("To:", student.phone);
    console.log("Message:", message);
    console.log("Status: Simulated successfully");
}


// =====================================
// DISPLAY WAITLIST
// =====================================

function renderWaitlist(searchTerm = "") {

    waitlistBody.innerHTML = "";

    const filteredStudents = students.filter(student => {

        const search = searchTerm.toLowerCase();

        return (
            student.name.toLowerCase().includes(search) ||
            student.phone.includes(search) ||
            student.className.toLowerCase().includes(search)
        );
    });

    const waitingQueue = students.filter(
        student => student.status === "Waiting"
    );

    emptyMessage.style.display =
        filteredStudents.length === 0 ? "block" : "none";

    filteredStudents.forEach(student => {

        // Position in waiting queue
        const position = student.status === "Waiting"
            ? waitingQueue.findIndex(s => s.id === student.id) + 1
            : "-";

        const row = document.createElement("tr");

        const cells = [
            position,
            student.name,
            student.phone,
            student.className
        ];

        cells.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        // Status
        const statusCell = document.createElement("td");

        const badge = document.createElement("span");
        badge.className = student.status === "Offered"
            ? "status-badge offered"
            : "status-badge";

        badge.textContent = student.status;

        statusCell.appendChild(badge);
        row.appendChild(statusCell);

        // Delete button
        const actionCell = document.createElement("td");

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Remove";
        deleteButton.className = "delete-btn";

        deleteButton.addEventListener("click", function() {
            removeStudent(student.id);
        });

        actionCell.appendChild(deleteButton);
        row.appendChild(actionCell);

        waitlistBody.appendChild(row);
    });
}


// =====================================
// REMOVE STUDENT
// =====================================

function removeStudent(id) {

    const confirmDelete = confirm(
        "Are you sure you want to remove this student?"
    );

    if (!confirmDelete) return;

    const student = students.find(s => s.id === id);

    if (!student) return;

    // Return seat if an offered student is removed
    if (student.status === "Offered") {
        seats++;
    }

    students = students.filter(
        student => student.id !== id
    );

    // Allocate returned seat to next student
    processWaitlist();

    saveData();
    renderAll();
}


// =====================================
// DISPLAY SMS HISTORY
// =====================================

function renderSMSHistory() {

    smsHistory.innerHTML = "";

    if (notifications.length === 0) {

        const empty = document.createElement("p");
        empty.className = "empty-message";
        empty.textContent = "No SMS notifications yet.";

        smsHistory.appendChild(empty);
        return;
    }

    notifications.forEach(notification => {

        const item = document.createElement("div");
        item.className = "sms-item";

        const heading = document.createElement("h4");
        heading.textContent = notification.name +
            " - " + notification.phone;

        const message = document.createElement("p");
        message.textContent = notification.message;

        const time = document.createElement("p");
        time.textContent = "Time: " + notification.time;

        const status = document.createElement("span");
        status.className = "sms-success";
        status.textContent = notification.status;

        item.appendChild(heading);
        item.appendChild(message);
        item.appendChild(time);
        item.appendChild(status);

        smsHistory.appendChild(item);
    });
}


// =====================================
// UPDATE DASHBOARD
// =====================================

function updateDashboard() {

    totalStudents.textContent = students.length;

    waitingStudents.textContent = students.filter(
        student => student.status === "Waiting"
    ).length;

    availableSeats.textContent = seats;

    totalSMS.textContent = notifications.length;
}


// =====================================
// SEARCH STUDENTS
// =====================================

searchInput.addEventListener("input", function() {

    renderWaitlist(searchInput.value.trim());
});


// =====================================
// DISPLAY FORM MESSAGES
// =====================================

function showMessage(message, type) {

    formMessage.textContent = message;

    formMessage.style.color =
        type === "success" ? "#15803d" : "#dc2626";
}


// =====================================
// RENDER ALL SECTIONS
// =====================================

function renderAll() {

    renderWaitlist(searchInput.value.trim());

    renderSMSHistory();

    updateDashboard();
}

processWaitlist();

saveData();

renderAll();
