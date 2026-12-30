# Install
```bash
. ~/.pyenv/versions/venv/bin/activate
ansible-galaxy install -r requirements.yml
vagrant up
```

# Files to provide in folder templates:
 - `.ssh/id_rsa`
 - `.ssh/id_rsa.pub`
 - `.htpasswd`

# Local install

Enable `network.host: 0.0.0.0` in elasticsearch.yml
Disable iptable

# Fix to apply
https://github.com/nickjj/ansible-iptables/pull/2/files

# DNS

Set DNS search.mtg-search.com and report.mtg-search.com to the VPS, see steps in playbook.yml

# Provision
```bash
ansible-playbook playbook.yml -i hosts.ini
```

# Release

Bump version, `sbt dist` and create release on github.

# Deploy site

Push `www/` to the OVH hosting via SFTP:
```bash
./deploy-www.sh
```
HOST, USER and the password are read from `ftp.conf` (gitignored). Files land in the remote `www` folder.

Cache policy (set in `www/.htaccess`): HTML is served `no-cache` (always revalidated, so a new deploy is picked up immediately); JS/CSS are cached 15 minutes then revalidated, so changes propagate within 15 minutes.
