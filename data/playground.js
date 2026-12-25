(function (root) {
  const PLAYGROUND_DBS = [
    {
      id: 'students',
      label: 'Students',
      desc: 'Practice filtering, sorting, averages, and adding/updating grades.',
      schemaSql: `
        CREATE TABLE students (
          id INTEGER PRIMARY KEY,
          name TEXT NOT NULL,
          grade TEXT NOT NULL,
          score INTEGER NOT NULL,
          city TEXT NOT NULL
        );
      `,
      seedSql: `
        INSERT INTO students VALUES
          (1, 'Aarav', 'A', 92, 'Mumbai'),
          (2, 'Maya', 'B', 81, 'Delhi'),
          (3, 'Noah', 'A', 95, 'Bengaluru'),
          (4, 'Priya', 'C', 68, 'Mumbai'),
          (5, 'Liam', 'B', 84, 'Pune'),
          (6, 'Zara', 'A', 89, 'Delhi'),
          (7, 'Ethan', 'B', 77, 'Pune'),
          (8, 'Ananya', 'A', 94, 'Bengaluru');
      `,
      examples: [
        { label: 'See all students', sql: 'SELECT * FROM students ORDER BY score DESC;' },
        { label: 'Top scorers (90+)', sql: 'SELECT name, score, city\nFROM students\nWHERE score >= 90\nORDER BY score DESC;' },
        { label: 'Average by city', sql: 'SELECT city, COUNT(*) AS kids, ROUND(AVG(score), 1) AS avg_score\nFROM students\nGROUP BY city\nORDER BY avg_score DESC;' },
        { label: 'Add a new student (INSERT)', sql: "INSERT INTO students VALUES (9, 'Leo', 'A', 91, 'Chennai');\nSELECT * FROM students WHERE id = 9;" },
        { label: 'Update a score (UPDATE)', sql: "UPDATE students SET score = 75, grade = 'B' WHERE name = 'Priya';\nSELECT * FROM students WHERE name = 'Priya';" },
      ],
    },
    {
      id: 'movies',
      label: 'Movies',
      desc: 'Fun movie catalog to try LIKE, GROUP BY, ratings, and sorting.',
      schemaSql: `
        CREATE TABLE movies (
          id INTEGER PRIMARY KEY,
          title TEXT NOT NULL,
          genre TEXT NOT NULL,
          year INTEGER NOT NULL,
          rating REAL NOT NULL,
          minutes INTEGER NOT NULL
        );
      `,
      seedSql: `
        INSERT INTO movies VALUES
          (1, 'Harbor Chase', 'Action', 2022, 8.1, 118),
          (2, 'Paper Boats', 'Drama', 2019, 8.7, 104),
          (3, 'Midnight Express', 'Mystery', 2023, 8.4, 126),
          (4, 'Coffee & Rain', 'Comedy', 2021, 7.3, 95),
          (5, 'Starlight Run', 'Sci-Fi', 2024, 8.9, 142),
          (6, 'Old Compass', 'Mystery', 2018, 7.8, 112),
          (7, 'City Laughs', 'Comedy', 2020, 7.6, 99),
          (8, 'Neon Sky', 'Sci-Fi', 2022, 8.2, 130);
      `,
      examples: [
        { label: 'Highest rated', sql: 'SELECT title, genre, rating\nFROM movies\nORDER BY rating DESC\nLIMIT 5;' },
        { label: 'Count by genre', sql: 'SELECT genre, COUNT(*) AS total, ROUND(AVG(rating), 1) AS avg_rating\nFROM movies\nGROUP BY genre;' },
        { label: 'Movies after 2021', sql: 'SELECT title, year, minutes\nFROM movies\nWHERE year > 2021\nORDER BY year DESC;' },
        { label: 'Delete a movie (DELETE)', sql: "DELETE FROM movies WHERE title = 'Coffee & Rain';\nSELECT * FROM movies;" },
      ],
    },
    {
      id: 'orders',
      label: 'Shop Orders',
      desc: 'Practice JOINs, sums, and real-world store data with two tables.',
      schemaSql: `
        CREATE TABLE customers (
          cust_id INTEGER PRIMARY KEY,
          name TEXT NOT NULL,
          city TEXT NOT NULL
        );
        CREATE TABLE orders (
          order_id INTEGER PRIMARY KEY,
          cust_id INTEGER NOT NULL,
          item TEXT NOT NULL,
          price INTEGER NOT NULL,
          qty INTEGER NOT NULL,
          FOREIGN KEY (cust_id) REFERENCES customers(cust_id)
        );
      `,
      seedSql: `
        INSERT INTO customers VALUES
          (1, 'Riya', 'Mumbai'),
          (2, 'Kabir', 'Delhi'),
          (3, 'Sofia', 'Bengaluru'),
          (4, 'Omar', 'Pune');
        INSERT INTO orders VALUES
          (101, 1, 'Notebook', 150, 2),
          (102, 1, 'Pen Set', 90, 3),
          (103, 2, 'Desk Lamp', 1200, 1),
          (104, 3, 'Backpack', 950, 1),
          (105, 3, 'Bottle', 300, 2),
          (106, 1, 'Mug', 250, 1);
      `,
      examples: [
        { label: 'Join customers + orders', sql: 'SELECT c.name, o.item, o.price * o.qty AS total\nFROM orders o\nJOIN customers c ON c.cust_id = o.cust_id\nORDER BY total DESC;' },
        { label: 'Who spent the most?', sql: 'SELECT c.name, SUM(o.price * o.qty) AS total_spent\nFROM orders o\nJOIN customers c ON c.cust_id = o.cust_id\nGROUP BY c.cust_id, c.name\nORDER BY total_spent DESC;' },
        { label: 'Customers with 0 orders', sql: 'SELECT c.name, c.city\nFROM customers c\nLEFT JOIN orders o ON o.cust_id = c.cust_id\nWHERE o.order_id IS NULL;' },
        { label: 'Create your own table', sql: 'CREATE TABLE wishlist (id INTEGER PRIMARY KEY, item TEXT);\nINSERT INTO wishlist VALUES (1, \'Headphones\'), (2, \'Kindle\');\nSELECT * FROM wishlist;' },
      ],
    },
  ];

  root.CASEFILE_PLAYGROUND = { PLAYGROUND_DBS };
})(typeof window !== 'undefined' ? window : globalThis);
