CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS users (
    id VARCHAR PRIMARY KEY,
    username VARCHAR UNIQUE NOT NULL,
    email VARCHAR UNIQUE NOT NULL,
    hashed_password VARCHAR NOT NULL,
    avatar VARCHAR,
    role VARCHAR NOT NULL DEFAULT 'student',
    grade_level VARCHAR NOT NULL,
    learning_style VARCHAR DEFAULT 'visual',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);

CREATE TABLE IF NOT EXISTS conversations (
    id VARCHAR PRIMARY KEY,
    user_id VARCHAR NOT NULL REFERENCES users(id),
    title VARCHAR NOT NULL,
    context JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_conversations_user_id ON conversations(user_id);
CREATE INDEX IF NOT EXISTS idx_conversations_user_id_updated_at ON conversations(user_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS messages (
    id VARCHAR PRIMARY KEY,
    conversation_id VARCHAR NOT NULL REFERENCES conversations(id),
    role VARCHAR NOT NULL,
    content TEXT NOT NULL,
    content_type VARCHAR DEFAULT 'text',
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_messages_conversation_id ON messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_messages_conversation_id_timestamp ON messages(conversation_id, timestamp ASC);

CREATE TABLE IF NOT EXISTS knowledge_points (
    id VARCHAR PRIMARY KEY,
    title VARCHAR NOT NULL,
    description TEXT,
    content TEXT NOT NULL,
    examples JSONB,
    grade_level VARCHAR NOT NULL,
    difficulty INTEGER DEFAULT 1,
    topic_layer INTEGER NOT NULL,
    subject_area VARCHAR NOT NULL,
    tags JSONB,
    prerequisites JSONB,
    parent_id VARCHAR REFERENCES knowledge_points(id),
    content_type VARCHAR DEFAULT 'concept',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_knowledge_points_title ON knowledge_points(title);
CREATE INDEX IF NOT EXISTS idx_knowledge_points_grade_level_subject ON knowledge_points(grade_level, subject_area);
CREATE INDEX IF NOT EXISTS idx_knowledge_points_topic_layer ON knowledge_points(topic_layer);

CREATE TABLE IF NOT EXISTS learning_records (
    id VARCHAR PRIMARY KEY,
    user_id VARCHAR NOT NULL REFERENCES users(id),
    knowledge_point_id VARCHAR REFERENCES knowledge_points(id),
    topic VARCHAR NOT NULL,
    status VARCHAR DEFAULT 'not_started',
    score FLOAT,
    duration INTEGER,
    interaction_type VARCHAR NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_learning_records_user_id ON learning_records(user_id);
CREATE INDEX IF NOT EXISTS idx_learning_records_user_id_topic ON learning_records(user_id, topic);

CREATE TABLE IF NOT EXISTS storybooks (
    id VARCHAR PRIMARY KEY,
    user_id VARCHAR NOT NULL REFERENCES users(id),
    title VARCHAR NOT NULL,
    topic VARCHAR NOT NULL,
    grade_level VARCHAR NOT NULL,
    is_shared BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_storybooks_user_id ON storybooks(user_id);
CREATE INDEX IF NOT EXISTS idx_storybooks_user_id_created_at ON storybooks(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS story_pages (
    id VARCHAR PRIMARY KEY,
    storybook_id VARCHAR NOT NULL REFERENCES storybooks(id),
    page_number VARCHAR NOT NULL,
    text TEXT NOT NULL,
    scene_description TEXT,
    image_url VARCHAR,
    audio_url VARCHAR,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_story_pages_storybook_id_page_number ON story_pages(storybook_id, page_number);

CREATE TABLE IF NOT EXISTS quizzes (
    id VARCHAR PRIMARY KEY,
    title VARCHAR NOT NULL,
    topic VARCHAR NOT NULL,
    grade_level VARCHAR NOT NULL,
    difficulty INTEGER DEFAULT 1,
    questions_count INTEGER DEFAULT 5,
    time_limit INTEGER DEFAULT 300,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_quizzes_topic_grade_level ON quizzes(topic, grade_level);
CREATE INDEX IF NOT EXISTS idx_quizzes_is_active_difficulty ON quizzes(is_active, difficulty);

CREATE TABLE IF NOT EXISTS questions (
    id VARCHAR PRIMARY KEY,
    quiz_id VARCHAR REFERENCES quizzes(id),
    type VARCHAR NOT NULL,
    content TEXT NOT NULL,
    options JSONB,
    correct_answer JSONB NOT NULL,
    explanation TEXT,
    score INTEGER DEFAULT 10,
    "order" INTEGER DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_questions_quiz_id_order ON questions(quiz_id, "order");

CREATE TABLE IF NOT EXISTS quiz_results (
    id VARCHAR PRIMARY KEY,
    user_id VARCHAR NOT NULL REFERENCES users(id),
    quiz_id VARCHAR REFERENCES quizzes(id),
    score INTEGER DEFAULT 0,
    total_score INTEGER DEFAULT 0,
    stars INTEGER DEFAULT 0,
    correct_count INTEGER DEFAULT 0,
    total_count INTEGER DEFAULT 0,
    combo INTEGER DEFAULT 0,
    max_combo INTEGER DEFAULT 0,
    time_used INTEGER DEFAULT 0,
    answers JSONB,
    is_passed BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_quiz_results_user_id_created_at ON quiz_results(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS user_progress (
    id VARCHAR PRIMARY KEY,
    user_id VARCHAR NOT NULL UNIQUE REFERENCES users(id),
    total_points INTEGER DEFAULT 0,
    total_stars INTEGER DEFAULT 0,
    total_quizzes INTEGER DEFAULT 0,
    total_correct INTEGER DEFAULT 0,
    total_answered INTEGER DEFAULT 0,
    max_combo INTEGER DEFAULT 0,
    completed_topics JSONB DEFAULT '[]'::jsonb,
    unlocked_topics JSONB DEFAULT '[]'::jsonb,
    daily_streak INTEGER DEFAULT 0,
    last_active_date VARCHAR,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_user_progress_user_id ON user_progress(user_id);