const API_URL = 'http://localhost:5000/api';

// ============== MOVIES PAGE ==============
async function loadMovies() {
    const container = document.getElementById('movies-container');
    if (!container) return;

    try {
        const response = await fetch(`${API_URL}/movies`);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const movies = await response.json();

        if (movies.length === 0) {
            container.innerHTML = '<div class="loading">No movies available. Please add movies to the database.</div>';
            return;
        }

        container.innerHTML = movies.map(movie => `
            <div class="movie-card">
                <div class="movie-poster">🎬</div>
                <div class="movie-info">
                    <h3>${movie.title}</h3>
                    <p>${movie.description ? movie.description.substring(0, 100) + '...' : 'No description available'}</p>
                    <div class="movie-meta">
                        <span>🎭 ${movie.genre || 'N/A'}</span>
                        <span>⏱️ ${movie.duration ? movie.duration + ' min' : 'N/A'}</span>
                        <span>⭐ ${movie.rating || 'N/A'}</span>
                    </div>
                    <a href="booking.html?movie=${movie.id}" class="btn-primary">Book Now</a>
                </div>
            </div>
        `).join('');
    } catch (error) {
        console.error('Error loading movies:', error);
        container.innerHTML = `
            <div class="loading">
                <p>❌ Error loading movies. Make sure backend is running on http://localhost:5000</p>
                <p style="margin-top: 1rem; font-size: 0.9rem;">Run: <code>cd backend && npm start</code></p>
            </div>
        `;
    }
}

// ============== BOOKING PAGE ==============
let selectedShow = null;
let selectedSeats = [];
let currentMovieId = null;

async function initBooking() {
    const movieSelect = document.getElementById('movie-select');
    if (!movieSelect) return;

    // Check if movie ID in URL
    const urlParams = new URLSearchParams(window.location.search);
    currentMovieId = urlParams.get('movie');

    // Load movies into dropdown
    try {
        const response = await fetch(`${API_URL}/movies`);
        const movies = await response.json();

        movies.forEach(movie => {
            const option = document.createElement('option');
            option.value = movie.id;
            option.textContent = movie.title;
            movieSelect.appendChild(option);
        });

        if (currentMovieId) {
            movieSelect.value = currentMovieId;
            loadShows(currentMovieId);
        }
    } catch (error) {
        console.error('Error loading movies:', error);
    }

    movieSelect.addEventListener('change', (e) => {
        if (e.target.value) {
            loadShows(e.target.value);
        }
    });
}

async function loadShows(movieId) {
    const showsSection = document.getElementById('shows-section');
    const showsContainer = document.getElementById('shows-container');
    
    if (!showsSection || !showsContainer) return;

    try {
        const response = await fetch(`${API_URL}/movies/${movieId}/shows`);
        const shows = await response.json();

        if (shows.length === 0) {
            showsContainer.innerHTML = '<div class="loading">No shows available for this movie.</div>';
            showsSection.style.display = 'block';
            return;
        }

        showsContainer.innerHTML = shows.map(show => `
            <div class="show-card" data-show-id="${show.id}" data-price="${show.price}">
                <div class="show-time">🕐 ${new Date(show.show_time).toLocaleString('en-IN', {
                    date

: 'dd MMM yyyy',
                    hour: '2-digit',
                    minute: '2-digit'
                })}</div>
                <div class="theater-name">📍 ${show.theater_name}, ${show.location}</div>
                <div class="show-price">₹${show.price}</div>
                <div>Seats Available: ${show.available_seats}</div>
            </div>
        `).join('');

        showsSection.style.display = 'block';

        // Add click handlers
        document.querySelectorAll('.show-card').forEach(card => {
            card.addEventListener('click', () => {
                document.querySelectorAll('.show-card').forEach(c => c.classList.remove('selected'));
                card.classList.add('selected');
                selectedShow = {
                    id: parseInt(card.dataset.showId),
                    price: parseFloat(card.dataset.price)
                };
                loadSeats(selectedShow.id);
            });
        });
    } catch (error) {
        console.error('Error loading shows:', error);
        showsContainer.innerHTML = '<div class="loading">Error loading shows</div>';
    }
}

function loadSeats(showId) {
    const seatsSection = document.getElementById('seats-section');
    const seatMap = document.getElementById('seat-map');
    
    if (!seatsSection || !seatMap) return;

    seatsSection.style.display = 'block';
    selectedSeats = [];
    updateBookingSummary();

    // Generate sample seats (6 rows x 10 columns)
    const seats = [];
    const rows = ['A', 'B', 'C', 'D', 'E', 'F'];
    const cols = 10;

    rows.forEach(row => {
        for (let col = 1; col <= cols; col++) {
            seats.push({
                number: `${row}${col}`,
                isBooked: Math.random() < 0.25 // 25% chance of being booked
            });
        }
    });

    seatMap.innerHTML = seats.map(seat => {
        const className = seat.isBooked ? 'booked' : 'available';
        return `
            <div class="seat ${className}" data-seat="${seat.number}" 
                 ${seat.isBooked ? 'style="cursor:not-allowed;"' : ''}>
                ${seat.number}
            </div>
        `;
    }).join('');

    // Add click handlers for available seats
    document.querySelectorAll('.seat.available').forEach(seat => {
        seat.addEventListener('click', () => {
            const seatNum = seat.dataset.seat;
            
            if (seat.classList.contains('selected')) {
                seat.classList.remove('selected');
                seat.classList.add('available');
                selectedSeats = selectedSeats.filter(s => s !== seatNum);
            } else {
                seat.classList.remove('available');
                seat.classList.add('selected');
                selectedSeats.push(seatNum);
            }
            
            updateBookingSummary();
        });
    });
}

function updateBookingSummary() {
    const selectedSeatsSpan = document.getElementById('selected-seats');
    const seatCountSpan = document.getElementById('seat-count');
    const totalPriceSpan = document.getElementById('total-price');
    const proceedBtn = document.getElementById('proceed-btn');

    if (selectedSeatsSpan) {
        selectedSeatsSpan.textContent = selectedSeats.length > 0 
            ? selectedSeats.join(', ') 
            : 'None';
    }

    if (seatCountSpan) {
        seatCountSpan.textContent = selectedSeats.length;
    }

    if (totalPriceSpan && selectedShow) {
        const total = selectedSeats.length * selectedShow.price;
        totalPriceSpan.textContent = total;
    }

    if (proceedBtn) {
        proceedBtn.disabled = selectedSeats.length === 0;
        
        // Remove old event listener by cloning
        const newBtn = proceedBtn.cloneNode(true);
        proceedBtn.parentNode.replaceChild(newBtn, proceedBtn);
        
        newBtn.addEventListener('click', () => {
            if (selectedSeats.length > 0 && selectedShow) {
                const total = selectedSeats.length * selectedShow.price;
                const bookingData = {
                    showId: selectedShow.id,
                    seats: selectedSeats,
                    totalPrice: total
                };
                localStorage.setItem('booking_data', JSON.stringify(bookingData));
                window.location.href = 'payment.html';
            }
        });
    }
}

// ============== PAYMENT PAGE ==============
function initPayment() {
    const paymentForm = document.getElementById('payment-form');
    if (!paymentForm) return;

    const bookingData = JSON.parse(localStorage.getItem('booking_data') || '{}');
    
    if (!bookingData.showId || !bookingData.seats) {
        window.location.href = 'booking.html';
        return;
    }

    // Display order summary
    const showId = bookingData.showId;
    const seats = bookingData.seats;
    const totalPrice = bookingData.totalPrice;

    document.getElementById('payment-seats').textContent = seats.join(', ');
    document.getElementById('payment-amount').textContent = totalPrice;
    document.getElementById('payment-show').textContent = `Show ID: ${showId} | ${seats.length} seats`;

    // Fetch movie info
    fetchMovieName(showId);

    paymentForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const cardNumber = document.getElementById('card-number').value;
        const expiry = document.getElementById('expiry').value;
        const cvv = document.getElementById('cvv').value;
        const cardName = document.getElementById('card-name').value;

        try {
            // First, create booking
            const bookingResponse = await fetch(`${API_URL}/bookings`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    user_id: 1, // Default user
                    show_id: bookingData.showId,
                    seats: bookingData.seats,
                    total_price: bookingData.totalPrice
                })
            });

            const bookingResult = await bookingResponse.json();

            if (!bookingResult.success) {
                throw new Error(bookingResult.error || 'Booking failed');
            }

            // Process payment
            const paymentResponse = await fetch(`${API_URL}/payments`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    booking_id: bookingResult.booking_id,
                    payment_method: 'card',
                    card_number: cardNumber,
                    expiry: expiry,
                    cvv: cvv
                })
            });

            const paymentResult = await paymentResponse.json();

            if (paymentResult.success) {
                document.getElementById('payment-form').style.display = 'none';
                document.getElementById('payment-success').style.display = 'block';
                document.getElementById('transaction-id').textContent = paymentResult.transaction_id;
                document.getElementById('booking-id-display').textContent = bookingResult.booking_id;
                localStorage.removeItem('booking_data');
            }
        } catch (error) {
            alert('❌ Payment failed. Please try again.\nError: ' + error.message);
            console.error('Error:', error);
        }
    });
}

async function fetchMovieName(showId) {
    try {
        // Get all movies and find the one with this show
        const response = await fetch(`${API_URL}/movies`);
        const movies = await response.json();
        
        for (const movie of movies) {
            const showsResponse = await fetch(`${API_URL}/movies/${movie.id}/shows`);
            const shows = await showsResponse.json();
            
            if (shows.some(show => show.id === showId)) {
                document.getElementById('payment-movie').textContent = movie.title;
                break;
            }
        }
    } catch (error) {
        console.error('Error fetching movie name:', error);
    }
}

// Format card number with spaces
document.addEventListener('DOMContentLoaded', () => {
    const cardInput = document.getElementById('card-number');
    if (cardInput) {
        cardInput.addEventListener('input', (e) => {
            let value = e.target.value.replace(/\s/g, '').replace(/\D/g, '');
            let formattedValue = value.match(/.{1,4}/g)?.join(' ') || value;
            e.target.value = formattedValue;
        });
    }

    const expiryInput = document.getElementById('expiry');
    if (expiryInput) {
        expiryInput.addEventListener('input', (e) => {
            let value = e.target.value.replace(/\D/g, '');
            if (value.length >= 2) {
                value = value.substring(0, 2) + '/' + value.substring(2, 4);
            }
            e.target.value = value;
        });
    }
});