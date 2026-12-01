# Publish the Vacation plugin on GitHub

This guide covers publishing the source repository and attaching an installable Mattermost plugin archive to a GitHub Release. It does not publish the plugin to the Mattermost Marketplace.

## English

### 1. Create your GitHub repository

The plugin repository is `netrogaite/mattermost-plugin-vacation`. This checkout originally had `origin` set to the Mattermost starter-template repository, so the project remote must point to the plugin repository before pushing:

```sh
git remote set-url origin git@github.com:netrogaite/mattermost-plugin-vacation.git
git push -u origin master
```

If the repository remote is not configured yet, add it with `git remote add origin git@github.com:netrogaite/mattermost-plugin-vacation.git`. If your GitHub repository uses a different default branch, push and select that branch instead.

### 2. Set the plugin ID and version

The manifest uses the plugin ID `com.github.netrogaite.vacation`. Keep this ID stable after publishing; Mattermost uses it to identify plugin installations and upgrades.

The Marketplace release is version `1.0.0`. Set the `version` in `plugin.json` to the release version, using semantic versioning. Use the same version for the Git tag with a `v` prefix: `v1.0.0`.

### 3. Build and check the archive

From the repository root, build the plugin:

```sh
make dist
```

The installable archive will be created in `dist/`, for example `dist/com.github.netrogaite.vacation-1.0.0.tar.gz`. Check the filename and version before publishing. Run the web app checks before release when you have changed the UI:

```sh
cd webapp
npm run lint
npm run check-types
npm run build
cd ..
```

### 4. Push the source and create a GitHub Release

Commit the release changes, push them to your repository, and push the matching tag:

```sh
git add -A
git commit -m "Prepare Vacation plugin v1.0.0"
git push origin master
git tag -a v1.0.0 -m "Vacation plugin v1.0.0"
git push origin v1.0.0
```

Create a GitHub Release for `v1.0.0` and attach the archive from `dist/`. With GitHub CLI installed and authenticated, you can do this from the repository root:

```sh
gh release create v1.0.0 dist/com.github.netrogaite.vacation-1.0.0.tar.gz \
  --title "Vacation v1.0.0" \
  --notes "Vacation plugin release."
```

Users can download the archive from the Release and install it in Mattermost through **System Console → Plugins → Plugin Management**. Plugin uploads must be enabled by the Mattermost administrator.

## Русский

### 1. Создайте репозиторий на GitHub

Репозиторий плагина: `netrogaite/mattermost-plugin-vacation`. Изначально `origin` этого клона указывал на Mattermost Starter Template, поэтому перед отправкой проверьте его и настройте на репозиторий плагина:

```sh
git remote set-url origin git@github.com:netrogaite/mattermost-plugin-vacation.git
git push -u origin master
```

Если remote ещё не настроен, добавьте его командой `git remote add origin git@github.com:netrogaite/mattermost-plugin-vacation.git`. Если в GitHub используется другая основная ветка, отправьте её и выберите её вместо `master`.

### 2. Укажите ID и версию плагина

В manifest указан ID плагина `com.github.netrogaite.vacation`. Не меняйте его после публикации: Mattermost использует ID для определения установленных плагинов и их обновлений.

Версия релиза для Marketplace — `1.0.0`. Укажите версию в `plugin.json` в формате SemVer. Для Git-тега используйте ту же версию с префиксом `v`: `v1.0.0`.

### 3. Соберите и проверьте архив

Из корневой папки репозитория выполните:

```sh
make dist
```

Архив плагина появится в папке `dist/`, например `dist/com.github.netrogaite.vacation-1.0.0.tar.gz`. Перед публикацией проверьте имя файла и версию. Если вы меняли интерфейс, перед выпуском выполните проверки веб-приложения:

```sh
cd webapp
npm run lint
npm run check-types
npm run build
cd ..
```

### 4. Отправьте исходный код и создайте GitHub Release

Зафиксируйте изменения, отправьте их в свой репозиторий и отправьте соответствующий тег:

```sh
git add -A
git commit -m "Prepare Vacation plugin v1.0.0"
git push origin master
git tag -a v1.0.0 -m "Vacation plugin v1.0.0"
git push origin v1.0.0
```

Создайте на GitHub Release для `v1.0.0` и прикрепите архив из `dist/`. Если установлен и авторизован GitHub CLI, создайте релиз из корня репозитория:

```sh
gh release create v1.0.0 dist/com.github.netrogaite.vacation-1.0.0.tar.gz \
  --title "Vacation v1.0.0" \
  --notes "Vacation plugin release."
```

Пользователи смогут скачать архив со страницы Release и установить его в Mattermost через **System Console → Plugins → Plugin Management**. Загрузку плагинов должен разрешить администратор Mattermost.
