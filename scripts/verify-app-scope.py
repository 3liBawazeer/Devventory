"""Verify the production SQLite DDL against fresh and existing databases."""
import re
import sqlite3
from pathlib import Path

source = Path('src/main/database/client.ts').read_text()
ddl = re.search(r'sqlite.exec\(`(.*?)`\);', source, re.S).group(1)
section = source.split('// Add nullable application scope')[1].split('// Ensure columns')[0]
blocks = re.findall(r'sqlite.exec\(`(.*?)`\);', section, re.S)

for existing in (False, True):
    db = sqlite3.connect(':memory:')
    db.execute('PRAGMA foreign_keys = ON')
    db.executescript(ddl)
    db.execute("INSERT INTO projects(id,name,created_at,updated_at,last_activity_at) VALUES(1,'P','now','now','now'),(2,'Other','now','now','now')")
    db.execute("INSERT INTO project_apps(id,project_id,name,created_at,updated_at) VALUES(1,1,'Web','now','now'),(2,2,'Other app','now','now')")
    if existing:
        db.execute("INSERT INTO tasks(project_id,title,created_at,updated_at) VALUES(1,'Existing','now','now')")
    # Run migration twice to verify it is safe on subsequent launches.
    for _ in range(2):
        for table in ('tasks', 'issues', 'notes', 'services_list'):
            if not any(row[1] == 'app_id' for row in db.execute(f'PRAGMA table_info({table})')):
                db.execute(blocks[0].replace('${table}', table))
            db.executescript(blocks[1].replace('${table}', table))
        db.executescript(blocks[2])
    if existing:
        assert db.execute('SELECT app_id FROM tasks').fetchone() == (None,)
    for table in ('tasks', 'issues', 'notes', 'services_list'):
        title = 'service_name' if table == 'services_list' else 'title'
        db.execute(f"INSERT INTO {table}(project_id,app_id,{title},created_at,updated_at) VALUES(1,1,'Linked','now','now')")
        try:
            db.execute(f'UPDATE {table} SET app_id=2 WHERE app_id=1')
        except sqlite3.IntegrityError:
            pass
        else:
            raise AssertionError('Cross-project link accepted')
    db.execute('INSERT INTO service_apps(service_id,app_id) VALUES(1,1)')
    try:
        db.execute('INSERT INTO service_apps(service_id,app_id) VALUES(1,2)')
    except sqlite3.IntegrityError:
        pass
    else:
        raise AssertionError('Cross-project service link accepted')
    db.execute('DELETE FROM project_apps WHERE id=1')
    for table in ('tasks', 'issues', 'notes', 'services_list'):
        assert not db.execute(f'SELECT id FROM {table} WHERE app_id IS NOT NULL').fetchall()
    assert not db.execute('SELECT * FROM service_apps').fetchall()
print('App scope verified: migration, project isolation, and deletion preserve records.')
