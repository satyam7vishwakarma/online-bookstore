
require("dotenv").config();

const mongoose = require("mongoose");
const slugify = require("slugify");
const Book = require("./models/Book");
const connectDB = require("./config/db");

const books = [
  { title: "Atomic Habits", author: "James Clear", price: 499, stock: 10, image: "/uploads/book1.jpg" },
  { title: "Rich Dad Poor Dad", author: "Robert Kiyosaki", price: 399, stock: 12, image: "/uploads/book2.jpg" },
  { title: "The Alchemist", author: "Paulo Coelho", price: 299, stock: 8, image: "/uploads/book3.jpg" },
  { title: "Think and Grow Rich", author: "Napoleon Hill", price: 350, stock: 15, image: "/uploads/book4.jpg" },
  { title: "Deep Work", author: "Cal Newport", price: 450, stock: 9, image: "/uploads/book5.jpg" },
  { title: "The Power of Now", author: "Eckhart Tolle", price: 380, stock: 7, image: "/uploads/book6.jpg" },
  { title: "Ikigai", author: "Hector Garcia", price: 420, stock: 10, image: "/uploads/book7.jpg" },
  { title: "The Psychology of Money", author: "Morgan Housel", price: 480, stock: 14, image: "/uploads/book8.jpg" },
  { title: "Do Epic Shit", author: "Ankur Warikoo", price: 350, stock: 10, image: "/uploads/book9.jpg" },
  { title: "Can't Hurt Me", author: "David Goggins", price: 520, stock: 6, image: "/uploads/book10.jpg" },

  { title: "The 5 AM Club", author: "Robin Sharma", price: 350, stock: 10, image: "/uploads/book11.jpg" },
  { title: "The Secret", author: "Rhonda Byrne", price: 399, stock: 12, image: "/uploads/book12.jpg" },
  { title: "Think Like a Monk", author: "Jay Shetty", price: 299, stock: 10, image: "/uploads/book13.jpg" },
  { title: "The Monk Who Sold His Ferrari", author: "Robin Sharma", price: 320, stock: 8, image: "/uploads/book14.jpg" },
  { title: "The 7 Habits of Highly Effective People", author: "Stephen Covey", price: 450, stock: 9, image: "/uploads/book15.jpg" },
  { title: "The Power of Positive Thinking", author: "Norman Vincent Peale", price: 299, stock: 10, image: "/uploads/book16.jpg" },
  { title: "Start With Why", author: "Simon Sinek", price: 399, stock: 12, image: "/uploads/book17.jpg" },
  { title: "Zero to One", author: "Peter Thiel", price: 350, stock: 10, image: "/uploads/book18.jpg" },
  { title: "The Lean Startup", author: "Eric Ries", price: 499, stock: 7, image: "/uploads/book19.jpg" },
  { title: "The Richest Man in Babylon", author: "George S. Clason", price: 250, stock: 15, image: "/uploads/book20.jpg" },

  { title: "Wings of Fire", author: "A.P.J. Abdul Kalam", price: 250, stock: 20, image: "/uploads/book21.jpg" },
  { title: "Malgudi Days", author: "R.K. Narayan", price: 220, stock: 15, image: "/uploads/book22.jpg" },
  { title: "The Blue Umbrella", author: "Ruskin Bond", price: 180, stock: 10, image: "/uploads/book23.jpg" },
  { title: "Train to Pakistan", author: "Khushwant Singh", price: 299, stock: 8, image: "/uploads/book24.jpg" },
  { title: "The Guide", author: "R.K. Narayan", price: 280, stock: 12, image: "/uploads/book25.jpg" },
  { title: "Harry Potter and the Philosopher's Stone", author: "J.K. Rowling", price: 499, stock: 15, image: "/uploads/book26.jpg" },
  { title: "The Hobbit", author: "J.R.R. Tolkien", price: 399, stock: 10, image: "/uploads/book27.jpg" },
  { title: "The Little Prince", author: "Antoine de Saint-Exupery", price: 199, stock: 14, image: "/uploads/book28.jpg" },
  { title: "The Great Gatsby", author: "F. Scott Fitzgerald", price: 250, stock: 9, image: "/uploads/book29.jpg" },
  { title: "Pride and Prejudice", author: "Jane Austen", price: 299, stock: 11, image: "/uploads/book30.jpg" },

  { title: "JavaScript: The Good Parts", author: "Douglas Crockford", price: 450, stock: 10, image: "/uploads/book31.jpg" },
  { title: "Eloquent JavaScript", author: "Marijn Haverbeke", price: 499, stock: 12, image: "/uploads/book32.jpg" },
  { title: "Clean Code", author: "Robert C. Martin", price: 599, stock: 8, image: "/uploads/book33.jpg" },
  { title: "Python Crash Course", author: "Eric Matthes", price: 550, stock: 10, image: "/uploads/book34.jpg" },
  { title: "The C Programming Language", author: "Brian Kernighan", price: 399, stock: 7, image: "/uploads/book35.jpg" },
  { title: "Java: The Complete Reference", author: "Herbert Schildt", price: 650, stock: 9, image: "/uploads/book36.jpg" },
  { title: "Learning React", author: "Alex Banks", price: 599, stock: 11, image: "/uploads/book37.jpg" },
  { title: "Computer Networks", author: "Andrew S. Tanenbaum", price: 699, stock: 6, image: "/uploads/book38.jpg" },
  { title: "Database System Concepts", author: "Abraham Silberschatz", price: 650, stock: 10, image: "/uploads/book39.jpg" },
  { title: "Introduction to Algorithms", author: "Thomas H. Cormen", price: 899, stock: 5, image: "/uploads/book40.jpg" },

  { title: "A Brief History of Time", author: "Stephen Hawking", price: 450, stock: 10, image: "/uploads/book41.jpg" },
  { title: "Sapiens", author: "Yuval Noah Harari", price: 550, stock: 12, image: "/uploads/book42.jpg" },
  { title: "The Intelligent Investor", author: "Benjamin Graham", price: 499, stock: 8, image: "/uploads/book43.jpg" },
  { title: "The Art of War", author: "Sun Tzu", price: 199, stock: 15, image: "/uploads/book44.jpg" },
  { title: "Man's Search for Meaning", author: "Viktor Frankl", price: 299, stock: 9, image: "/uploads/book45.jpg" },
  { title: "The Subtle Art of Not Giving a F*ck", author: "Mark Manson", price: 399, stock: 10, image: "/uploads/book46.jpg" },
  { title: "The Four Agreements", author: "Don Miguel Ruiz", price: 250, stock: 12, image: "/uploads/book47.jpg" },
  { title: "The Fault in Our Stars", author: "John Green", price: 299, stock: 8, image: "/uploads/book48.jpg" },
  { title: "The Hunger Games", author: "Suzanne Collins", price: 450, stock: 10, image: "/uploads/book49.jpg" },
  { title: "The Kite Runner", author: "Khaled Hosseini", price: 350, stock: 14, image: "/uploads/book50.jpg" }
];

// Generate unique slug for every book
books.forEach((book) => {
  book.slug = slugify(book.title, {
    lower: true,
    strict: true
  });
});

const importData = async () => {
  try {
    await connectDB();

    // Remove old books and import fresh 50 books
    await Book.deleteMany({});

    await Book.insertMany(books);

    console.log("🔥 50 Books Inserted Successfully!");

    const count = await Book.countDocuments();
    console.log("Total Books in Database:", count);

    await mongoose.disconnect();
    process.exit(0);

  } catch (error) {
    console.error("❌ Import Error:", error);

    await mongoose.disconnect();
    process.exit(1);
  }
};

importData();
