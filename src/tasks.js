export const tasks = [
  [
    "Create a table named projects with id INTEGER PRIMARY KEY and title TEXT NOT NULL.",
    "CREATE TABLE projects(id INTEGER PRIMARY KEY,title TEXT NOT NULL)",
  ],
  [
    "Add student 5, Neha, with score 91 in team 2.",
    "INSERT INTO students VALUES(5,'Neha',91,2)",
  ],
  [
    "Show name and score for scores of 85 or higher, highest score first.",
    "SELECT name,score FROM students WHERE score>=85 ORDER BY score DESC",
  ],
  [
    "Change the score of student 1 to 99.",
    "UPDATE students SET score=99 WHERE id=1",
  ],
  ["Delete only the student with id 3.", "DELETE FROM students WHERE id=3"],
  [
    "Show team_id and average score for each non-null team, ordered by team_id.",
    "SELECT team_id,AVG(score) FROM students WHERE team_id IS NOT NULL GROUP BY team_id ORDER BY team_id",
  ],
  [
    "Show student name and team title for matched students only, ordered by student id.",
    "SELECT s.name,t.title FROM students s JOIN teams t ON t.id=s.team_id ORDER BY s.id",
  ],
  [
    "Return names scoring below the overall average, in alphabetical order.",
    "SELECT name FROM students WHERE score<(SELECT AVG(score) FROM students) ORDER BY name",
  ],
  [
    "Show name and row number, from lowest to highest score.",
    "SELECT name,ROW_NUMBER() OVER(ORDER BY score) FROM students ORDER BY score",
  ],
  [
    "Create an index named idx_name on the name column of students.",
    "CREATE INDEX idx_name ON students(name)",
  ],
  [
    "Begin a transaction, delete all students, then roll it back.",
    "BEGIN;DELETE FROM students;ROLLBACK",
  ],
  [
    "Add a TEXT column called email to students and drop the teams table.",
    "ALTER TABLE students ADD COLUMN email TEXT; DROP TABLE teams",
  ],
];
export const seed =
  "CREATE TABLE teams(id INTEGER PRIMARY KEY,title TEXT);INSERT INTO teams VALUES(1,'Core'),(2,'Web');CREATE TABLE students(id INTEGER PRIMARY KEY,name TEXT,score INTEGER,team_id INTEGER);INSERT INTO students VALUES(1,'Asha',85,1),(2,'Ravi',72,2),(3,'Dev',95,1),(4,'Zoya',80,NULL);";
